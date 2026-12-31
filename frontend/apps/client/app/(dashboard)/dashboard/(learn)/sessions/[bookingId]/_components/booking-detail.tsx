"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { CalendarBlankIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { SessionBadge } from "@workspace/ui/components/session-badge"
import { StarRating } from "@workspace/ui/components/star-rating"

import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import { ApiError } from "@/lib/api-client"
import { getBookingReviews, type UserReview } from "@/lib/review-api"
import { confirmBooking, getBooking, type Booking } from "@/lib/session-api"

import {
  getBookingActions,
  getPartner,
  getRoomHref,
  getRoomOpensAt,
} from "../../../../../_shared/components/booking-actions"
import { BookingStatusBadge } from "../../../../../_shared/components/booking-status-badge"
import { CancelSessionDialog } from "../../../../../_shared/components/cancel-session-dialog"
import { useNotificationEvent } from "../../../../../_shared/components/notifications-provider"
import { ReportDialog } from "../../../../../_shared/components/report-dialog"
import { ReviewDialog } from "../../../../../_shared/components/review-dialog"
import { useCompleteBooking } from "../../../../../_shared/components/use-complete-booking"
import { formatDateTimeRange } from "../../../../_components/home-data"

type LoadError = { code: string; message: string }

const CONFIRM_ERRORS: Record<string, string> = {
  SESSION_ALREADY_STARTED: "Too late: the session has already started.",
  BOOKING_INVALID_TRANSITION:
    "This request was already answered or cancelled. Its current status is shown now.",
  ONLY_TEACHER_CAN_CONFIRM: "Only the teacher can confirm this request.",
  BOOKING_NOT_FOUND: "This session no longer exists.",
}

function describeLoadError(error: unknown): LoadError {
  if (error instanceof ApiError) {
    if (error.code === "BOOKING_NOT_FOUND") {
      return {
        code: error.code,
        message: "This session doesn’t exist, or you’re not part of it.",
      }
    }
    return {
      code: error.code,
      message: `The session could not be loaded (${error.code}). Try again.`,
    }
  }
  return {
    code: "NETWORK_ERROR",
    message: "Couldn’t reach SkillSwap. Check your connection and try again.",
  }
}

function ReviewItem({ review, title }: { review: UserReview; title: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">{title}</p>
        <StarRating value={review.stars} />
      </div>
      {review.comment ? (
        <p className="text-sm wrap-anywhere whitespace-pre-wrap">
          {review.comment}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">No comment.</p>
      )}
    </div>
  )
}

export function BookingDetail({ bookingId }: { bookingId: string }) {
  const { accessToken, currentUser, isLoading: isAuthLoading } = useAuth()
  const [booking, setBooking] = useState<Booking | null>(null)
  const [reviews, setReviews] = useState<UserReview[] | null>(null)
  const [loadError, setLoadError] = useState<LoadError | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [isConfirming, setIsConfirming] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isCancelOpen, setIsCancelOpen] = useState(false)
  const [isReviewOpen, setIsReviewOpen] = useState(false)
  const [isReviewRequired, setIsReviewRequired] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const reviewPromptedFor = useRef<string | null>(null)

  const reload = useCallback(() => setRetryCount((count) => count + 1), [])
  useNotificationEvent(
    ({ parsed }) => parsed.kind === "booking" && parsed.bookingId === bookingId,
    reload
  )
  const { complete, pendingId: completingId } = useCompleteBooking({
    onStale: reload,
  })

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (isAuthLoading || !accessToken) return

    const controller = new AbortController()
    setLoadError(null)
    Promise.all([
      getBooking(bookingId, accessToken, controller.signal),
      getBookingReviews(bookingId, accessToken, controller.signal),
    ])
      .then(([nextBooking, nextReviews]) => {
        setBooking(nextBooking)
        setReviews(nextReviews)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(describeLoadError(error))
      })

    return () => controller.abort()
  }, [bookingId, accessToken, isAuthLoading, retryCount])

  useEffect(() => {
    if (!booking || booking.status !== "COMPLETED" || !currentUser || !reviews)
      return

    const hasReviewed = reviews.some(
      (review) => review.reviewerId === currentUser.id
    )
    if (hasReviewed) {
      if (reviewPromptedFor.current === booking.id) {
        setIsReviewRequired(false)
        setIsReviewOpen(false)
      }
      return
    }
    if (reviewPromptedFor.current === booking.id) return

    reviewPromptedFor.current = booking.id
    setIsReviewRequired(true)
    setIsReviewOpen(true)
  }, [booking, currentUser, reviews])

  if (loadError && !booking) {
    return (
      <Card role="alert">
        <CardHeader>
          <CardTitle>
            {loadError.code === "BOOKING_NOT_FOUND"
              ? "Session not found"
              : "Could not load this session"}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p>{loadError.message}</p>
          <div className="flex gap-3">
            {loadError.code !== "BOOKING_NOT_FOUND" && (
              <Button type="button" variant="outline" onClick={reload}>
                Try again
              </Button>
            )}
            <Link
              href="/dashboard/history"
              className="w-fit self-center text-sm font-medium text-primary underline"
            >
              Go to your history
            </Link>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!booking || !reviews || !currentUser) {
    return <p className="text-muted-foreground">Loading the session…</p>
  }

  const partner = getPartner(booking, currentUser.id)
  const myReview = reviews.find((item) => item.reviewerId === currentUser.id)
  const theirReview = reviews.find((item) => item.reviewerId !== currentUser.id)
  const actions = getBookingActions(booking, currentUser.id, !!myReview, now)
  const isBusy = isConfirming || completingId !== null

  async function handleConfirm() {
    if (!booking || !accessToken || isBusy) return
    setIsConfirming(true)
    setActionError(null)
    try {
      setBooking(await confirmBooking(booking.id, accessToken))
    } catch (error) {
      setActionError(
        error instanceof ApiError
          ? (CONFIRM_ERRORS[error.code] ??
              `The request could not be confirmed (${error.code}).`)
          : "Could not reach the server. Try again."
      )
      if (error instanceof ApiError) reload()
    } finally {
      setIsConfirming(false)
    }
  }

  async function handleComplete() {
    if (!booking) return
    const updated = await complete(booking)
    if (updated) {
      setBooking(updated)
      setIsReviewRequired(true)
      setIsReviewOpen(true)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <Link
        href="/dashboard/history"
        className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        Back to history
      </Link>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SessionBadge kind={partner.isTeacher ? "teaching" : "learning"} />
          <BookingStatusBadge booking={booking} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight wrap-anywhere">
          <Link
            href={`/dashboard/lessons/${encodeURIComponent(booking.lessonId)}`}
            className="underline-offset-4 hover:underline"
          >
            {booking.lessonTitle}
          </Link>
        </h1>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <Link
              href={`/dashboard/people/${encodeURIComponent(partner.id)}`}
              className="group/partner flex min-w-0 items-center gap-3"
            >
              <UserAvatar
                size="lg"
                userId={partner.id}
                avatarUrl={partner.avatarUrl}
              />
              <span className="grid min-w-0">
                <span className="text-xs text-muted-foreground">
                  {partner.isTeacher ? "Your learner" : "Your teacher"}
                </span>
                <span className="truncate font-medium underline-offset-4 group-hover/partner:underline">
                  {partner.name}
                </span>
              </span>
            </Link>
            <ReportDialog bookingId={booking.id} name={partner.name} />
          </div>

          <p className="flex items-start gap-2 text-sm">
            <CalendarBlankIcon
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <time dateTime={booking.startsAt}>
              {formatDateTimeRange(booking.startsAt, booking.endsAt)}
            </time>
          </p>
          <p className="text-sm text-muted-foreground">
            {booking.videoCall ? "Video call included" : "No video call"}
          </p>

          {booking.status === "CONFIRMED" && !actions.joinRoom && (
            <p className="text-sm text-muted-foreground">
              The session room opens at{" "}
              {getRoomOpensAt(booking).toLocaleTimeString(undefined, {
                hour: "numeric",
                minute: "2-digit",
              })}
              , when the session starts.
            </p>
          )}

          {booking.status === "CONFIRMED" &&
            now >= Date.parse(booking.startsAt) &&
            !partner.isTeacher && (
              <p className="text-sm text-muted-foreground">
                Your teacher marks the session as done at the end. Reviews open
                then.
              </p>
            )}

          {actionError && (
            <p role="alert" className="text-sm text-destructive">
              {actionError}
            </p>
          )}
        </CardContent>

        {Object.values(actions).some(Boolean) && (
          <CardFooter className="flex flex-wrap justify-end gap-2">
            {actions.cancel && (
              <Button
                type="button"
                variant="ghost"
                className="text-muted-foreground hover:text-destructive"
                disabled={isBusy}
                onClick={() => setIsCancelOpen(true)}
              >
                {booking.status === "REQUESTED"
                  ? "Cancel request"
                  : "Cancel session"}
              </Button>
            )}
            {actions.decline && (
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => setIsCancelOpen(true)}
              >
                Decline
              </Button>
            )}
            {actions.confirm && (
              <Button
                type="button"
                disabled={isBusy}
                onClick={() => void handleConfirm()}
              >
                {isConfirming ? "Confirming…" : "Confirm"}
              </Button>
            )}
            {actions.joinRoom && (
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={getRoomHref(booking)} />}
              >
                Join room
              </Button>
            )}
            {actions.markDone && (
              <Button
                type="button"
                disabled={isBusy}
                onClick={() => void handleComplete()}
              >
                {completingId ? "Saving…" : "Mark as done"}
              </Button>
            )}
            {actions.review && (
              <Button type="button" onClick={() => setIsReviewOpen(true)}>
                Leave a review
              </Button>
            )}
          </CardFooter>
        )}
      </Card>

      {booking.status === "COMPLETED" && (
        <Card>
          <CardHeader>
            <CardTitle>Reviews</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {myReview ? (
              <ReviewItem
                review={myReview}
                title={`Your review of ${partner.name}`}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                You haven’t reviewed {partner.name} yet.
              </p>
            )}
            {theirReview ? (
              <ReviewItem
                review={theirReview}
                title={`${partner.name}’s review of you`}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                {partner.name} hasn’t left a review yet.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <CancelSessionDialog
        booking={booking}
        open={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        onCancelled={setBooking}
        onStale={reload}
      />
      <ReviewDialog
        booking={booking}
        open={isReviewOpen}
        mustReview={isReviewRequired}
        onOpenChange={(open) => {
          setIsReviewOpen(open)
          if (!open) setIsReviewRequired(false)
        }}
        onReviewed={(review) =>
          setReviews((current) => (current ? [...current, review] : [review]))
        }
        onStale={reload}
      />
    </div>
  )
}
