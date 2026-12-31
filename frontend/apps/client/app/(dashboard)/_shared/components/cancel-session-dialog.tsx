"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { toast } from "@workspace/ui/components/sonner"

import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import { cancelBooking, type Booking } from "@/lib/session-api"

import { formatDateTimeRange } from "../../dashboard/_components/home-data"

const CANCEL_ERRORS: Record<string, string> = {
  UNAUTHENTICATED: "Your session expired. Sign in again to cancel.",
  SESSION_ALREADY_STARTED:
    "This session has already started, so it can no longer be cancelled.",
  BOOKING_INVALID_TRANSITION:
    "This session was already cancelled or completed. Its new status is shown now.",
  BOOKING_NOT_FOUND: "This session no longer exists.",
  NOT_YOUR_BOOKING: "You are not part of this session.",
}

const STALE_CODES = new Set([
  "BOOKING_INVALID_TRANSITION",
  "BOOKING_NOT_FOUND",
  "SESSION_ALREADY_STARTED",
])

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    return (
      CANCEL_ERRORS[error.code] ??
      `The session could not be cancelled (${error.code}). Try again.`
    )
  }
  return "Could not reach the server. Check your connection and try again."
}

export function canCancelBooking(booking: Booking, now = Date.now()) {
  return (
    (booking.status === "REQUESTED" || booking.status === "CONFIRMED") &&
    Date.parse(booking.startsAt) > now
  )
}

export function CancelSessionDialog({
  booking,
  open,
  onOpenChange,
  onCancelled,
  onStale,
}: {
  booking: Booking | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCancelled: (updated: Booking) => void
  onStale?: () => void
}) {
  const { accessToken, currentUser } = useAuth()
  const [isCancelling, setIsCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!booking) return null

  const isTeacher = currentUser?.id === booking.teacherId
  const partner = isTeacher ? booking.learnerName : booking.teacherName
  const isConfirmed = booking.status === "CONFIRMED"

  async function confirm() {
    if (!booking || isCancelling) return
    if (!accessToken) {
      setError(CANCEL_ERRORS.UNAUTHENTICATED ?? null)
      return
    }
    setIsCancelling(true)
    setError(null)
    try {
      const updated = await cancelBooking(booking.id, accessToken)
      onCancelled(updated)
      onOpenChange(false)
      toast.success(
        `Session cancelled. ${partner} has been notified${isTeacher ? " and the time is free again on your calendar" : ""}.`
      )
    } catch (cancelError) {
      setError(describeError(cancelError))
      if (
        cancelError instanceof ApiError &&
        STALE_CODES.has(cancelError.code)
      ) {
        onStale?.()
      }
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isCancelling) return
        if (!next) setError(null)
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader className="wrap-anywhere">
          <DialogTitle>
            {isConfirmed ? "Cancel this session?" : "Cancel this request?"}
          </DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">
              {booking.lessonTitle}
            </span>{" "}
            with {partner},{" "}
            {formatDateTimeRange(booking.startsAt, booking.endsAt)}.
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {isConfirmed
            ? `${partner} already counts on this session. They will be notified, and it can’t be undone.`
            : `${partner} will be notified. This can’t be undone.`}{" "}
          The session stays in both histories as cancelled.
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isCancelling}
            onClick={() => onOpenChange(false)}
          >
            Keep session
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isCancelling}
            onClick={() => void confirm()}
          >
            {isCancelling ? "Cancelling…" : "Cancel session"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
