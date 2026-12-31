import { useEffect, useSyncExternalStore } from "react"

import { useAuth } from "@/components/auth-provider"
import { getReportedBookingIds } from "@/lib/report-api"

// One list for the whole app: the history shows many report buttons at once.
type Reported = { userId: string; ids: ReadonlySet<string> | "failed" | null }

let reported: Reported | null = null
const listeners = new Set<() => void>()

function update(next: Reported) {
  reported = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function markBookingReported(userId: string, bookingId: string) {
  const known = reported?.userId === userId ? reported.ids : null
  update({
    userId,
    ids: new Set([...(known instanceof Set ? known : []), bookingId]),
  })
}

export function useCanReport(bookingId: string) {
  const { accessToken, currentUser } = useAuth()
  const userId = currentUser?.id ?? null
  const state = useSyncExternalStore(
    subscribe,
    () => reported,
    () => null
  )

  useEffect(() => {
    if (!accessToken || !userId || reported?.userId === userId) return
    update({ userId, ids: null })
    getReportedBookingIds(accessToken).then(
      (ids) => {
        if (reported?.userId !== userId) return
        const sent = reported.ids instanceof Set ? reported.ids : []
        update({ userId, ids: new Set([...ids, ...sent]) })
      },
      () => {
        if (reported?.userId === userId && reported.ids === null) {
          update({ userId, ids: "failed" })
        }
      }
    )
  }, [accessToken, userId])

  if (!userId || state?.userId !== userId || state.ids === null) return false
  // Not knowing must not stop anyone from reporting: the API still checks.
  return state.ids === "failed" || !state.ids.has(bookingId)
}
