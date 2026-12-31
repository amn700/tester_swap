const LOCK_NAME = "skillswap-auth-refresh"
const LEASE_MS = 10_000
const SETTLE_MS = 50

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

function readLease(): { id: string; until: number } | null {
  try {
    const lease = JSON.parse(window.localStorage.getItem(LOCK_NAME) ?? "null")
    return typeof lease?.id === "string" && lease.until > Date.now()
      ? lease
      : null
  } catch {
    return null
  }
}

// Two tabs that write at the same moment both wait, then only the last writer
// still finds its own id. The lease expires, so a closed tab blocks nobody.
async function withLease<T>(task: () => Promise<T>): Promise<T> {
  const id = `${Date.now()}-${Math.random()}`
  try {
    while (readLease()?.id !== id) {
      if (!readLease()) {
        window.localStorage.setItem(
          LOCK_NAME,
          JSON.stringify({ id, until: Date.now() + LEASE_MS })
        )
      }
      await wait(SETTLE_MS)
    }
  } catch {
    return task() // storage is blocked: refresh without a lock
  }

  try {
    return await task()
  } finally {
    if (readLease()?.id === id) window.localStorage.removeItem(LOCK_NAME)
  }
}

// One tab refreshes at a time: the backend closes every session when it sees
// the same refresh token twice. navigator.locks needs HTTPS or localhost.
export function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof window === "undefined") return task()
  if ("locks" in navigator) {
    return navigator.locks.request(LOCK_NAME, task) as Promise<T>
  }
  return withLease(task)
}
