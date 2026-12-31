"use client"

import { useEffect, useId, useRef, useState } from "react"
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
import {
  getSharedBookingIds,
  REPORT_MAX_LENGTH,
  sendReport,
} from "@/lib/report-api"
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
  name: string
  isInToolbar?: boolean
} & (
  | { bookingId: string; userId?: undefined }
  | { userId: string; bookingId?: undefined }
)

export function ReportDialog({
  name,
  isInToolbar = false,
  bookingId,
  userId,
}: ReportDialogProps) {
  const { accessToken } = useAuth()
  const accessTokenRef = useRef(accessToken)
  const textId = useId()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sharedIds, setSharedIds] = useState<string[] | null>(null)
  const [hasLoadError, setHasLoadError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    accessTokenRef.current = accessToken
  }, [accessToken])

  useEffect(() => {
    if (!open || !userId) return
    const controller = new AbortController()
    setSharedIds(null)
    setHasLoadError(false)
    getSharedBookingIds(userId, accessTokenRef.current, controller.signal)
      .then(setSharedIds)
      .catch(() => {
        if (!controller.signal.aborted) setHasLoadError(true)
      })
    return () => controller.abort()
  }, [open, userId, retryCount])

  const bookingIds = bookingId ? [bookingId] : sharedIds

  async function submit() {
    const details = text.trim()
    if (isSending || !details || !bookingIds?.length) return
    if (!accessToken) {
      setError(REPORT_ERRORS.UNAUTHENTICATED!)
      return
    }

    setIsSending(true)
    setError(null)
    try {
      for (const [index, id] of bookingIds.entries()) {
        try {
          await sendReport(id, details, accessToken)
          break
        } catch (sendError) {
          const isReported =
            sendError instanceof ApiError &&
            sendError.code === "REPORT_ALREADY_SENT"
          if (!isReported || index === bookingIds.length - 1) throw sendError
        }
      }
      setOpen(false)
      toast.success("Report sent. Our team will look into it.")
    } catch (submitError) {
      setError(
        userId &&
          submitError instanceof ApiError &&
          submitError.code === "REPORT_ALREADY_SENT"
          ? `You already reported every session you booked with ${name}.`
          : describeReportError(submitError)
      )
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
            size={isInToolbar ? "sm" : "default"}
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
            {userId
              ? "Tell our team about an inappropriate picture, messages, or a problem in a session. Only the team reads it."
              : "Tell our team what happened in this session. Only the team reads it, and you can report a session once."}
          </DialogDescription>
        </DialogHeader>

        {hasLoadError ? (
          <div className="flex flex-col items-start gap-3 text-sm">
            <p role="alert" className="text-destructive">
              Could not check your sessions with {name}.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : !bookingIds ? (
          <p role="status" className="text-sm text-muted-foreground">
            Checking your sessions with {name}…
          </p>
        ) : bookingIds.length === 0 ? (
          <p className="text-sm wrap-anywhere">
            You can only report members you have booked a session with, and you
            have none with {name} yet.
          </p>
        ) : (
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
        )}
      </DialogContent>
    </Dialog>
  )
}
