"use client"

import { useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { useCompleteBooking } from "../../_shared/components/use-complete-booking"
import { useLabBooking } from "./lab-booking-context"

export function useLeaveSession() {
  const router = useRouter()
  const { currentUser } = useAuth()
  const booking = useLabBooking()
  const { complete, pendingId } = useCompleteBooking()
  const canComplete = currentUser?.id === booking.teacherId

  const leave = useCallback(async () => {
    if (canComplete && !(await complete(booking))) return false
    router.replace(
      canComplete
        ? `/dashboard/sessions/${encodeURIComponent(booking.id)}`
        : "/dashboard"
    )
    return true
  }, [booking, canComplete, complete, router])

  return { leave, canComplete, isPending: pendingId === booking.id }
}
