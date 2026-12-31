import { NextRequest, NextResponse } from "next/server"

import { BACKEND_API_URL } from "@/lib/api-config"

const REFRESH_COOKIE = "skillswap_refresh"
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30

type AuthPayload = {
  twoFactorRequired?: boolean
  challengeToken?: string
  accessToken?: string
  refreshToken?: string
  accessTokenExpiresAt?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function errorResponse(
  status: number,
  code: string,
  message: string
) {
  return NextResponse.json({ code, message }, { status })
}

async function readJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw new Error("INVALID_REQUEST")
  }
}

async function backendRequest(path: string, body: unknown) {
  return fetch(`${BACKEND_API_URL}${path}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  })
}

async function readBackendPayload(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null
  }

  try {
    return await response.json()
  } catch {
    return {
      code: "INVALID_RESPONSE",
      message: "SkillSwap sent an answer this page couldn’t read. Try again.",
    }
  }
}

function setRefreshCookie(response: NextResponse, refreshToken: string) {
  response.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: REFRESH_MAX_AGE,
  })
}

function clearRefreshCookie(response: NextResponse) {
  response.cookies.set(REFRESH_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 0,
  })
}

function noSessionResponse() {
  const response = new NextResponse(null, { status: 204 })
  clearRefreshCookie(response)
  return response
}

// Chrome logs every 4xx as a console error. A wrong password or a taken email is
// an expected answer to these forms, so it goes out as a 200 with the refusal in
// the body; authRequest turns it back into an error with its real status.
// Rate limits and server failures keep their status.
function refusalResponse(status: number, payload: unknown) {
  if (status < 400 || status >= 500 || status === 429) {
    return NextResponse.json(payload, { status })
  }
  return NextResponse.json({
    refused: { ...(isRecord(payload) ? payload : {}), status },
  })
}

async function completeLogin(upstream: Response) {
  const payload = await readBackendPayload(upstream)
  if (!upstream.ok) {
    return refusalResponse(upstream.status, payload)
  }
  if (!isRecord(payload)) {
    return errorResponse(502, "INVALID_RESPONSE", "SkillSwap sent an answer this page couldn’t read. Try again.")
  }

  const auth = payload as AuthPayload
  if (auth.twoFactorRequired) {
    return NextResponse.json({
      twoFactorRequired: true,
      challengeToken: auth.challengeToken,
    })
  }
  if (
    typeof auth.accessToken !== "string" ||
    typeof auth.refreshToken !== "string" ||
    typeof auth.accessTokenExpiresAt !== "string"
  ) {
    return errorResponse(
      502,
      "INVALID_RESPONSE",
      "Signing in didn’t finish. Try again."
    )
  }

  const response = NextResponse.json({
    twoFactorRequired: false,
    accessToken: auth.accessToken,
    accessTokenExpiresAt: auth.accessTokenExpiresAt,
  })
  setRefreshCookie(response, auth.refreshToken)
  return response
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ action: string }> }
) {
  const { action } = await context.params

  if (action === "register") {
    let body: unknown
    try {
      body = await readJson(request)
    } catch {
      return errorResponse(400, "INVALID_REQUEST", "A JSON request body is required.")
    }

    let upstream: Response
    try {
      upstream = await backendRequest("/users", body)
    } catch {
      return errorResponse(
        502,
        "API_UNAVAILABLE",
        "Could not reach the account service."
      )
    }
    if (!upstream.ok) {
      return refusalResponse(upstream.status, await readBackendPayload(upstream))
    }
    return NextResponse.json(await readBackendPayload(upstream), {
      status: upstream.status,
      headers: upstream.headers.get("location")
        ? { Location: upstream.headers.get("location")! }
        : undefined,
    })
  }

  if (action === "login" || action === "2fa") {
    let body: unknown
    try {
      body = await readJson(request)
    } catch {
      return errorResponse(400, "INVALID_REQUEST", "A JSON request body is required.")
    }

    let upstream: Response
    try {
      upstream = await backendRequest(
        action === "login" ? "/auth/login" : "/auth/2fa",
        body
      )
    } catch {
      return errorResponse(
        502,
        "API_UNAVAILABLE",
        "Could not reach the authentication service."
      )
    }
    return completeLogin(upstream)
  }

  if (action === "refresh") {
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value
    if (!refreshToken) {
      return noSessionResponse()
    }

    let upstream: Response
    try {
      upstream = await backendRequest("/auth/refresh", { refreshToken })
    } catch {
      return errorResponse(
        502,
        "API_UNAVAILABLE",
        "Could not reach the authentication service."
      )
    }
    if (upstream.status === 401) {
      return noSessionResponse()
    }

    const response = await completeLogin(upstream)
    if (upstream.status >= 400 && upstream.status < 500) {
      clearRefreshCookie(response)
    }
    return response
  }

  if (action === "logout") {
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value
    if (!refreshToken) {
      const response = new NextResponse(null, { status: 204 })
      clearRefreshCookie(response)
      return response
    }

    let upstream: Response
    try {
      upstream = await backendRequest("/auth/logout", { refreshToken })
    } catch {
      const response = errorResponse(
        502,
        "API_UNAVAILABLE",
        "You’re signed out on this device, but SkillSwap couldn’t be reached to end the session everywhere."
      )
      clearRefreshCookie(response)
      return response
    }

    const payload = await readBackendPayload(upstream)
    const response = upstream.ok
      ? new NextResponse(null, { status: upstream.status })
      : NextResponse.json(payload, { status: upstream.status })
    clearRefreshCookie(response)
    return response
  }

  return errorResponse(404, "NOT_FOUND", "Unknown authentication action.")
}
