export const NEXT_PATH_COOKIE = "skillswap_next"

const DEFAULT_PATH = "/dashboard"

export function getSafeNextPath(next: string | null | undefined) {
  const isOurs =
    !!next && /^\/(dashboard|lab)(\/|\?|$)/.test(next) && !next.includes("\\")
  return isOurs ? next : DEFAULT_PATH
}

export function getPostSignInPath() {
  return getSafeNextPath(
    new URLSearchParams(window.location.search).get("next")
  )
}

export function rememberNextPath() {
  const secure = window.location.protocol === "https:" ? "; Secure" : ""
  document.cookie = `${NEXT_PATH_COOKIE}=${encodeURIComponent(getPostSignInPath())}; Path=/auth/callback; Max-Age=600; SameSite=Lax${secure}`
}
