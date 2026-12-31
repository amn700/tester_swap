"use client"

import { useCallback, useRef, useState } from "react"
import { toast } from "@workspace/ui/components/sonner"

import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import { completeBooking, type Booking } from "@/lib/session-api"

const COMPLETE_ERRORS: Record<string, string> = {
  UNAUTHENTICATED: "Your session expired. Sign in again.",
  SESSION_NOT_STARTED: "The session hasn’t started yet.",
  ONLY_TEACHER_CAN_COMPLETE: "Only the teacher can mark a session as done.",
  BOOKING_INVALID_TRANSITION:
    "This session is no longer confirmed. Its current status is shown now.",
  BOOKING_NOT_FOUND: "This session no longer exists.",
}

const STALE_CODES = new Set(["BOOKING_INVALID_TRANSITION", "BOOKING_NOT_FOUND"])

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    return (
      COMPLETE_ERRORS[error.code] ??
      `The session could not be marked as done (${error.code}). Try again.`
    )
  }
  return "Could not reach the server. Check your connection and try again."
}

export function useCompleteBooking({ onStale }: { onStale?: () => void } = {}) {
  const { accessToken } = useAuth()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const inFlight = useRef(false)

  const complete = useCallback(
    async (booking: Booking): Promise<Booking | null> => {
      if (inFlight.current) return null
      if (!accessToken) {
        toast.error(COMPLETE_ERRORS.UNAUTHENTICATED)
        return null
      }
      inFlight.current = true
      setPendingId(booking.id)
      try {
        const updated = await completeBooking(booking.id, accessToken)
        toast.success(
          "Session marked as done. You can both leave a review now."
        )
        return updated
      } catch (error) {
        toast.error(describeError(error))
        if (error instanceof ApiError && STALE_CODES.has(error.code)) {
          onStale?.()
        }
        return null
      } finally {
        inFlight.current = false
        setPendingId(null)
      }
    },
    [accessToken, onStale]
  )

  return { complete, pendingId }
}
