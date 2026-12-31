export interface AuthSession {
  accessToken: string
  accessTokenExpiresAt: string
}

export interface AuthResponse {
  twoFactorRequired: boolean
  challengeToken?: string
  accessToken?: string
  accessTokenExpiresAt?: string
}

export class AuthClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string
  ) {
    super(message)
    this.name = "AuthClientError"
  }
}

let refreshPromise: Promise<string | null> | null = null
const accessTokenListeners = new Set<(token: string | null) => void>()

// The newest token and when to replace it. Counted from when it arrived, so a
// wrong clock on this device doesn't matter.
let latest: { token: string; staleAt: number } | null = null
const REFRESH_EARLY_MS = 30_000

function getLifetimeMs(token: string) {
  try {
    const payload = token.split(".")[1] ?? ""
    const { iat, exp } = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    )
    const lifetime = (exp - iat) * 1000
    return lifetime > 0 ? lifetime : Infinity
  } catch {
    return Infinity
  }
}

// Refreshes an expired token before it is sent, instead of after a 401.
export async function getFreshAccessToken(token: string): Promise<string> {
  if (!latest) return token
  if (Date.now() < latest.staleAt) return latest.token
  return (await refreshAccessToken().catch(() => null)) ?? token
}

export function setAccessToken(token: string | null) {
  if (!token) {
    latest = null
  } else if (token !== latest?.token) {
    const lifetime = getLifetimeMs(token)
    const early = Math.min(REFRESH_EARLY_MS, lifetime / 2)
    latest = { token, staleAt: Date.now() + lifetime - early }
  }
  accessTokenListeners.forEach((listener) => listener(token))
}

export function subscribeToAccessToken(
  listener: (token: string | null) => void
) {
  accessTokenListeners.add(listener)
  return () => {
    accessTokenListeners.delete(listener)
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {}
}

export async function authRequest<T>(
  action: string,
  body: unknown
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/auth/${encodeURIComponent(action)}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    })
  } catch {
    throw new AuthClientError(
      0,
      "NETWORK_ERROR",
      "Could not reach the authentication service. Try again."
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new AuthClientError(
      response.status,
      "INVALID_RESPONSE",
      "The authentication service returned an invalid response."
    )
  }

  const answer = asRecord(payload)
  const refused = "refused" in answer ? asRecord(answer.refused) : null
  if (!response.ok || refused) {
    const error = refused ?? answer
    throw new AuthClientError(
      typeof refused?.status === "number" ? refused.status : response.status,
      typeof error.code === "string" ? error.code : "HTTP_ERROR",
      typeof error.message === "string"
        ? error.message
        : "The authentication request failed. Try again."
    )
  }

  return payload as T
}

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise
  }

  const refresh = async () => {
    const session = await authRequest<AuthSession | undefined>("refresh", {})
    const token = session?.accessToken ?? null
    setAccessToken(token)
    return token
  }

  const serializedRefresh = async () => {
    if (typeof navigator !== "undefined" && "locks" in navigator) {
      return navigator.locks.request("skillswap-admin-auth-refresh", refresh)
    }
    return refresh()
  }

  refreshPromise = serializedRefresh().finally(() => {
    refreshPromise = null
  })

  return refreshPromise
}
