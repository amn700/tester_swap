export const BACKEND_API_URL = (
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:8080/api"
).replace(/\/+$/, "")

export const BROWSER_API_URL = "/backend"
