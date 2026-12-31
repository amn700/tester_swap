"use client"

import { useEffect, useRef } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useRealtime } from "./realtime-provider"
import { getCompletedBookingId } from "./completed-booking-review"

export function CompletedBookingReviewRedirect() {
  const pathname = usePathname()
  const router = useRouter()
  const { subscribe } = useRealtime()
  const handledBookings = useRef(new Set<string>())

  useEffect(() => {
    const unsubscribe = subscribe("/user/queue/notifications", (body) => {
      const bookingId = getCompletedBookingId(body)
      if (!bookingId || handledBookings.current.has(bookingId)) return

      handledBookings.current.add(bookingId)
      const destination = `/dashboard/sessions/${encodeURIComponent(bookingId)}`
      if (pathname !== destination) router.replace(destination)
    })

    return unsubscribe
  }, [pathname, router, subscribe])

  return null
}
