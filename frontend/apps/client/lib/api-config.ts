const trimSlash = (url: string) => url.replace(/\/+$/, "")
const isAbsolute = (url: string) => /^https?:\/\//i.test(url)

const BROWSER_API_URL = trimSlash(
  process.env.NEXT_PUBLIC_API_BASE_URL ??
    (process.env.NODE_ENV === "production"
      ? "/api"
      : "http://localhost:8080/api")
)

export const BACKEND_API_URL = trimSlash(
  process.env.API_BASE_URL ??
    (isAbsolute(BROWSER_API_URL)
      ? BROWSER_API_URL
      : "http://localhost:8080/api")
)

export const API_BASE_URL =
  typeof window === "undefined" ? BACKEND_API_URL : BROWSER_API_URL

export const API_ORIGIN = isAbsolute(BROWSER_API_URL)
  ? new URL(BROWSER_API_URL).origin
  : ""

export const WS_URL = API_ORIGIN
  ? `${API_ORIGIN.replace(/^http/, "ws")}/ws`
  : typeof window === "undefined"
    ? ""
    : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws`
