const DEFAULT_PATH = "/dashboard"

export function getSafeNextPath(next: string | null | undefined) {
  const isOurs =
    !!next &&
    /^\/(dashboard|community|marketplace)(\/|\?|$)/.test(next) &&
    !next.includes("\\")
  return isOurs ? next : DEFAULT_PATH
}
