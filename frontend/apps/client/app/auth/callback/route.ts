import { NextRequest, NextResponse } from "next/server"

import { getSafeNextPath, NEXT_PATH_COOKIE } from "@/lib/next-path"

const REFRESH_COOKIE = "skillswap_refresh"
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30

export async function GET(request: NextRequest) {
  const refreshToken = request.nextUrl.searchParams.get("refreshToken")
  const nextPath = getSafeNextPath(request.cookies.get(NEXT_PATH_COOKIE)?.value)
  const isEmailMissing =
    request.nextUrl.searchParams.get("error") === "OAUTH_EMAIL_MISSING"
  const refusedPath = isEmailMissing ? "/auth/email-required" : "/signin"
  const destination = new URL(
    refreshToken ? nextPath : refusedPath,
    request.url
  )
  if (!refreshToken) {
    destination.searchParams.set("next", nextPath)
  }
  if (!refreshToken && !isEmailMissing) {
    for (const name of ["challengeToken", "error"]) {
      const value = request.nextUrl.searchParams.get(name)
      if (value)
        destination.hash = new URLSearchParams([[name, value]]).toString()
    }
  }
  const response = NextResponse.redirect(destination)
  response.cookies.set(NEXT_PATH_COOKIE, "", {
    path: "/auth/callback",
    maxAge: 0,
  })

  if (!refreshToken) {
    return response
  }

  response.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: REFRESH_MAX_AGE,
  })

  return response
}
