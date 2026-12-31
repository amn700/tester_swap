"use client"

import { useId, useState } from "react"
import { FlagIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import { toast } from "@workspace/ui/components/sonner"

import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import { markBookingReported, useCanReport } from "@/hooks/use-reported-bookings"
import { REPORT_MAX_LENGTH, sendReport } from "@/lib/report-api"
import { cn } from "@/lib/utils"

const REPORT_ERRORS: Record<string, string> = {
  UNAUTHENTICATED: "Your session expired. Sign in again to send a report.",
  REPORT_TEXT_REQUIRED: "Tell us what happened.",
  REPORT_TEXT_LENGTH: `Keep your report to ${REPORT_MAX_LENGTH} characters or fewer.`,
  REPORT_ALREADY_SENT: "You already reported this session.",
  BOOKING_NOT_FOUND: "This session can no longer be reported.",
  USER_NOT_FOUND: "Your account could not be found.",
}

function describeReportError(error: unknown) {
  if (error instanceof ApiError) {
    return REPORT_ERRORS[error.code] ?? "Could not send the report. Try again."
  }
  return "Could not reach the server. Check your connection and try again."
}

type ReportDialogProps = {
  bookingId: string
  name: string
  isInToolbar?: boolean
  isSmall?: boolean
}

export function ReportDialog({
  bookingId,
  name,
  isInToolbar = false,
  isSmall = false,
}: ReportDialogProps) {
  const { accessToken, currentUser } = useAuth()
  const canReport = useCanReport(bookingId)
  const textId = useId()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!canReport) return null

  async function submit() {
    const details = text.trim()
    if (isSending || !details) return
    if (!accessToken || !currentUser) {
      setError(REPORT_ERRORS.UNAUTHENTICATED!)
      return
    }

    setIsSending(true)
    setError(null)
    try {
      await sendReport(bookingId, details, accessToken)
      toast.success("Report sent. Our team will look into it.")
      markBookingReported(currentUser.id, bookingId)
    } catch (submitError) {
      const message = describeReportError(submitError)
      // Sent from another tab or device: the button has no use left.
      if (
        submitError instanceof ApiError &&
        submitError.code === "REPORT_ALREADY_SENT"
      ) {
        toast.error(message)
        markBookingReported(currentUser.id, bookingId)
      } else {
        setError(message)
      }
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (isSending) return
        setOpen(nextOpen)
        if (nextOpen) {
          setText("")
          setError(null)
        }
      }}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size={isInToolbar || isSmall ? "sm" : "default"}
            className={
              isInToolbar
                ? "h-8 w-8 gap-2 rounded-[var(--client-control-radius)] px-0 xl:w-auto xl:px-3"
                : "text-muted-foreground hover:text-destructive"
            }
            aria-label={`Report ${name}`}
            title={`Report ${name}`}
          >
            <FlagIcon className="size-4" weight="bold" />
            <span className={cn(isInToolbar && "hidden xl:inline")}>
              Report
            </span>
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="wrap-anywhere">
          <DialogTitle>Report {name}</DialogTitle>
          <DialogDescription>
            Tell our team what happened in this session. Only the team reads it,
            and you can report a session once.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <div className="space-y-2">
            <label htmlFor={textId} className="text-sm font-medium">
              What happened?
            </label>
            <textarea
              id={textId}
              required
              maxLength={REPORT_MAX_LENGTH}
              aria-describedby={`${textId}-count`}
              value={text}
              disabled={isSending}
              onChange={(event) => {
                setText(event.target.value)
                setError(null)
              }}
              placeholder="Share details that will help explain your concern."
              className="min-h-28 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p
              id={`${textId}-count`}
              className="text-xs text-muted-foreground"
            >
              {text.length} / {REPORT_MAX_LENGTH}
            </p>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSending || !text.trim()}>
              {isSending ? "Sending…" : "Send report"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
