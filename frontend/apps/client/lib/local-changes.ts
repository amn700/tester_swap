const REMEMBER_MS = 10_000

const recent = new Map<string, number>()

export function rememberLocalChange(id: string, now = Date.now()) {
  recent.set(id, now + REMEMBER_MS)
}

export function isLocalChange(id: string, now = Date.now()) {
  const until = recent.get(id)
  if (until === undefined) return false
  if (until <= now) {
    recent.delete(id)
    return false
  }
  return true
}
