"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { SessionBadge } from "@workspace/ui/components/session-badge"

import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import { ApiError } from "@/lib/api-client"
import { getBookingReviews } from "@/lib/review-api"
import { getBookingHistory, type Booking } from "@/lib/session-api"

import {
  getBookingActions,
  getPartner,
} from "../../../../_shared/components/booking-actions"
import { BookingStatusBadge } from "../../../../_shared/components/booking-status-badge"
import { useNotificationEvent } from "../../../../_shared/components/notifications-provider"
import { ReportDialog } from "../../../../_shared/components/report-dialog"
import { ReviewDialog } from "../../../../_shared/components/review-dialog"
import { useCompleteBooking } from "../../../../_shared/components/use-complete-booking"
import { formatDateTimeRange } from "../../../_components/home-data"

type Kind = "learning" | "teaching"
type Loaded = Record<
  Kind,
  { bookings: Booking[]; pages: number; hasMore: boolean }
>

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    return `Your history could not be loaded (${error.code}). Try again.`
  }
  return "Couldn’t reach SkillSwap. Check your connection and try again."
}

async function loadSide(
  kind: Kind,
  pages: number,
  accessToken: string,
  signal: AbortSignal
) {
  const bookings: Booking[] = []
  let hasMore = true
  for (let page = 0; page < pages && hasMore; page++) {
    const result = await getBookingHistory(kind, page, accessToken, signal)
    bookings.push(...result.bookings)
    hasMore = result.hasMore
  }
  return { bookings, pages, hasMore }
}

export function SessionHistory() {
  const { accessToken, currentUser, isLoading: isAuthLoading } = useAuth()
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [pages, setPages] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [retryCount, setRetryCount] = useState(0)
  const [reviewed, setReviewed] = useState<Record<string, boolean>>({})
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null)
  const [isReviewOpen, setIsReviewOpen] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const reload = useCallback(() => setRetryCount((count) => count + 1), [])
  useNotificationEvent(({ parsed }) => parsed.kind === "booking", reload)
  const { complete, pendingId: completingId } = useCompleteBooking({
    onStale: reload,
  })

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (isAuthLoading || !accessToken) return

    const controller = new AbortController()
    setIsLoading(true)
    setError(null)
    Promise.all([
      loadSide("learning", pages, accessToken, controller.signal),
      loadSide("teaching", pages, accessToken, controller.signal),
    ])
      .then(([learning, teaching]) => setLoaded({ learning, teaching }))
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) setError(describeError(loadError))
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [accessToken, isAuthLoading, pages, retryCount])

  const sessions = useMemo(() => {
    if (!loaded) return []
    return [...loaded.learning.bookings, ...loaded.teaching.bookings]
      .filter(
        (booking) =>
          booking.status === "CANCELLED" ||
          booking.status === "COMPLETED" ||
          Date.parse(booking.startsAt) <= now
      )
      .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
  }, [loaded, now])

  const completedIds = useMemo(
    () =>
      sessions
        .filter((booking) => booking.status === "COMPLETED")
        .map((booking) => booking.id)
        .join(","),
    [sessions]
  )
  useEffect(() => {
    const myId = currentUser?.id
    if (!accessToken || !myId || !completedIds) return

    const controller = new AbortController()
    const ids = completedIds.split(",")
    void Promise.all(
      ids.map((id) =>
        getBookingReviews(id, accessToken, controller.signal).then(
          (reviews) =>
            [id, reviews.some((r) => r.reviewerId === myId)] as const,
          () => null
        )
      )
    ).then((results) => {
      if (controller.signal.aborted) return
      setReviewed((current) => {
        const next = { ...current }
        for (const result of results) if (result) next[result[0]] = result[1]
        return next
      })
    })
    return () => controller.abort()
  }, [accessToken, currentUser?.id, completedIds, retryCount])

  function replaceBooking(updated: Booking) {
    setLoaded((current) => {
      if (!current) return current
      const swap = (list: Booking[]) =>
        list.map((item) => (item.id === updated.id ? updated : item))
      return {
        learning: {
          ...current.learning,
          bookings: swap(current.learning.bookings),
        },
        teaching: {
          ...current.teaching,
          bookings: swap(current.teaching.bookings),
        },
      }
    })
  }

  async function handleComplete(booking: Booking) {
    const updated = await complete(booking)
    if (!updated) return
    replaceBooking(updated)
    setReviewed((current) => ({ ...current, [updated.id]: false }))
    setReviewTarget(updated)
    setIsReviewOpen(true)
  }

  if (error && !loaded) {
    return (
      <Card role="alert">
        <CardContent className="flex flex-col items-start gap-3">
          <p>{error}</p>
          <Button type="button" variant="outline" onClick={reload}>
            Try again
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!loaded || !currentUser) {
    return <p className="text-muted-foreground">Loading your history…</p>
  }

  const hasMore = loaded.learning.hasMore || loaded.teaching.hasMore

  if (sessions.length === 0 && !hasMore) {
    return (
      <Empty className="border border-dashed bg-card/50">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClockCounterClockwiseIcon />
          </EmptyMedia>
          <EmptyTitle>No past sessions yet</EmptyTitle>
          <EmptyDescription>
            Sessions you teach or take show up here once they start, or as soon
            as they are cancelled.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            nativeButton={false}
            render={<Link href="/dashboard/discover" />}
          >
            Find a lesson
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent>
          <ul className="divide-y divide-border">
            {sessions.map((booking) => {
              const partner = getPartner(booking, currentUser.id)
              const hasMyReview =
                booking.status === "COMPLETED"
                  ? (reviewed[booking.id] ?? null)
                  : null
              const actions = getBookingActions(
                booking,
                currentUser.id,
                hasMyReview,
                now
              )
              return (
                <li
                  key={booking.id}
                  className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <UserAvatar
                    userId={partner.id}
                    avatarUrl={partner.avatarUrl}
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/dashboard/sessions/${encodeURIComponent(booking.id)}`}
                      className="block truncate font-medium underline-offset-4 hover:underline"
                    >
                      {booking.lessonTitle}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {partner.isTeacher
                        ? "with your learner"
                        : "with your teacher"}{" "}
                      {partner.name},{" "}
                      {formatDateTimeRange(booking.startsAt, booking.endsAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 max-sm:basis-full max-sm:pl-11">
                    <SessionBadge
                      kind={partner.isTeacher ? "teaching" : "learning"}
                    />
                    <BookingStatusBadge booking={booking} />
                    {actions.markDone && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={completingId !== null}
                        onClick={() => void handleComplete(booking)}
                      >
                        {completingId === booking.id
                          ? "Saving…"
                          : "Mark as done"}
                      </Button>
                    )}
                    {actions.review && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setReviewTarget(booking)
                          setIsReviewOpen(true)
                        }}
                      >
                        Review
                      </Button>
                    )}
                    {booking.status === "COMPLETED" && hasMyReview && (
                      <span className="text-xs text-muted-foreground">
                        Reviewed
                      </span>
                    )}
                    <ReportDialog
                      isSmall
                      bookingId={booking.id}
                      name={partner.name}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
          {sessions.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No past sessions on the loaded pages.
            </p>
          )}
        </CardContent>
      </Card>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {hasMore && (
        <Button
          type="button"
          variant="outline"
          className="self-center"
          disabled={isLoading}
          onClick={() => setPages((count) => count + 1)}
        >
          {isLoading ? "Loading…" : "Load older sessions"}
        </Button>
      )}

      <ReviewDialog
        booking={reviewTarget}
        open={isReviewOpen}
        onOpenChange={setIsReviewOpen}
        onReviewed={(review) =>
          setReviewed((current) => ({ ...current, [review.bookingId]: true }))
        }
        onStale={reload}
      />
    </div>
  )
}
