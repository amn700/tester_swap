// The browser may only reach these through /backend. Sign-in goes through
// /api/auth, which has its own rate limit and keeps the refresh token hidden.
export function isAllowedBackendPath(path: string[]) {
  // fetch() resolves dot segments, so admin/../auth/login would reach auth.
  if (
    path.some(
      (part) =>
        part === "" || part === "." || part === ".." || /[\\/]/.test(part)
    )
  ) {
    return false
  }
  return (
    (path[0] === "admin" && path.length > 1) || path.join("/") === "users/me"
  )
}
