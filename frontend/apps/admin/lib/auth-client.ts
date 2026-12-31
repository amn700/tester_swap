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

export function setAccessToken(token: string | null) {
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

  if (!response.ok) {
    const error =
      typeof payload === "object" && payload !== null
        ? (payload as Record<string, unknown>)
        : {}
    throw new AuthClientError(
      response.status,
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
