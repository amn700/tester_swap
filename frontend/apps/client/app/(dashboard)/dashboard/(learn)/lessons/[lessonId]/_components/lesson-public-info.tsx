"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  CalendarBlankIcon,
  CheckCircleIcon,
  PencilSimpleIcon,
} from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { StarRating } from "@workspace/ui/components/star-rating"

import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import { ApiError } from "@/lib/api-client"
import { getTeacherFreeSlots, type FreeSlot } from "@/lib/calendar-api"
import type { UserRating, UserReviewsPage } from "@/lib/review-api"
import { bookLesson } from "@/lib/session-api"
import { cn } from "@/lib/utils"

import { useTutorial } from "../../../../../_shared/components/tutorial-provider"

export type PublicResult<T> =
  { value: T; error: null } | { value: null; error: string }

function getErrorMessage(code: string) {
  return code === "NETWORK_ERROR"
    ? "Couldn’t reach SkillSwap. Check your connection and try again."
    : `The request failed (${code}).`
}

function getBookingErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    const messages: Record<string, string> = {
      UNAUTHENTICATED: "Your session expired. Sign in again to book.",
      LESSON_NOT_BOOKABLE: "This lesson is no longer available to book.",
      SLOT_NOT_THIS_TEACHER: "That time does not belong to this lesson.",
      CANNOT_BOOK_OWN_LESSON: "You cannot book your own lesson.",
      SLOT_STARTED: "That time has already started.",
      LESSON_NOT_FOUND: "This lesson is no longer available.",
      SLOT_NOT_FOUND: "That time is no longer available.",
      USER_NOT_FOUND: "Your account is no longer available. Sign in again.",
      // The backend says whether a free slot or a real session is in the way.
      YOU_ARE_BUSY: error.message,
    }
    return (
      messages[error.code] ??
      `The booking request failed (${error.code}). Please try again.`
    )
  }
  if (error instanceof TypeError) {
    return "Couldn’t reach SkillSwap. Check your connection and try again."
  }
  return error instanceof Error
    ? error.message
    : "Could not book this time. Please try again."
}

function getAvailabilityErrorCode(error: unknown) {
  if (error instanceof ApiError) return error.code
  return error instanceof TypeError ? "NETWORK_ERROR" : "UNKNOWN_ERROR"
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${minutes} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

function useTimeZone() {
  const [timeZone, setTimeZone] = useState<string | undefined>("UTC")
  useEffect(() => setTimeZone(undefined), [])
  return timeZone
}

function SectionError({ code }: { code: string }) {
  return (
    <p role="alert" className="text-sm text-destructive">
      {getErrorMessage(code)}
    </p>
  )
}

export function LessonBookingPanel({
  lessonId,
  teacherId,
  bookable,
  slots,
}: {
  lessonId: string
  teacherId: string
  bookable: boolean
  slots: PublicResult<FreeSlot[]>
}) {
  const { accessToken, currentUser, isLoading: isAuthLoading } = useAuth()
  const { finish: finishTutorial } = useTutorial()
  const timeZone = useTimeZone()
  const [availableSlots, setAvailableSlots] = useState(
    slots.error === null ? slots.value : []
  )
  const [availabilityError, setAvailabilityError] = useState(slots.error)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isBooking, setIsBooking] = useState(false)
  const [bookingError, setBookingError] = useState<string | null>(null)
  const [bookedSlot, setBookedSlot] = useState<FreeSlot | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    setAvailableSlots(slots.error === null ? slots.value : [])
    setAvailabilityError(slots.error)
  }, [slots])

  const days = useMemo(() => {
    const dayFormat = new Intl.DateTimeFormat("en", {
      timeZone,
      weekday: "long",
      month: "short",
      day: "numeric",
    })
    const groups = new Map<string, FreeSlot[]>()
    for (const slot of availableSlots) {
      const day = dayFormat.format(new Date(slot.startsAt))
      groups.set(day, [...(groups.get(day) ?? []), slot])
    }
    return [...groups]
  }, [availableSlots, timeZone])

  const timeFormat = new Intl.DateTimeFormat("en", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  })
  const selected = availableSlots.find((slot) => slot.id === selectedId) ?? null
  const isOwn = currentUser?.id === teacherId

  async function refreshAvailability() {
    setIsRefreshing(true)
    try {
      setAvailableSlots(await getTeacherFreeSlots(teacherId))
      setAvailabilityError(null)
    } catch (error) {
      setAvailabilityError(getAvailabilityErrorCode(error))
    } finally {
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    let active = true
    async function refreshQuietly() {
      if (document.visibilityState !== "visible") return
      try {
        const next = await getTeacherFreeSlots(teacherId)
        if (active) {
          setAvailableSlots(next)
          setAvailabilityError(null)
        }
      } catch {}
    }
    const timer = window.setInterval(() => void refreshQuietly(), 60_000)
    window.addEventListener("focus", refreshQuietly)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener("focus", refreshQuietly)
    }
  }, [teacherId])

  async function requestBooking() {
    if (!selected || !accessToken || !bookable || isBooking) return
    setIsBooking(true)
    setBookingError(null)
    try {
      await bookLesson(lessonId, selected.id, accessToken)
      setAvailableSlots((current) =>
        current.filter((item) => item.id !== selected.id)
      )
      setBookedSlot(selected)
      setSelectedId(null)
      finishTutorial("find-lesson")
    } catch (error) {
      if (
        error instanceof ApiError &&
        ["SLOT_TAKEN", "SLOT_NOT_FOUND", "SLOT_STARTED"].includes(error.code)
      ) {
        setBookingError("That time is no longer available. Pick another one.")
        setSelectedId(null)
        await refreshAvailability()
      } else {
        setBookingError(getBookingErrorMessage(error))
      }
    } finally {
      setIsBooking(false)
    }
  }

  const describeSlot = (slot: FreeSlot) =>
    `${new Intl.DateTimeFormat("en", {
      timeZone,
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(new Date(slot.startsAt))}, ${timeFormat.format(
      new Date(slot.startsAt)
    )}–${timeFormat.format(new Date(slot.endsAt))}`

  return (
    <Card data-tutorial="lesson-booking" className="lg:sticky lg:top-4">
      <CardHeader>
        <CardTitle>Book a session</CardTitle>
        <CardDescription>
          Pick a free time. The teacher confirms your request.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {!isAuthLoading && isOwn ? (
          <div className="flex flex-col gap-3 rounded-lg border border-dashed p-4 text-sm">
            <p className="font-medium">This is your lesson</p>
            <p className="text-muted-foreground">
              You can&apos;t book yourself. Learners see your free times here.
            </p>
            <Button
              variant="outline"
              className="w-fit"
              nativeButton={false}
              render={
                <Link
                  href={`/dashboard/lessons/${encodeURIComponent(lessonId)}/edit`}
                />
              }
            >
              <PencilSimpleIcon />
              Edit lesson
            </Button>
          </div>
        ) : !bookable ? (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            This lesson isn&apos;t open for booking right now.
          </p>
        ) : availabilityError !== null ? (
          <div className="flex flex-col items-start gap-3">
            <SectionError code={availabilityError} />
            <Button
              type="button"
              variant="outline"
              disabled={isRefreshing}
              onClick={() => void refreshAvailability()}
            >
              {isRefreshing ? "Refreshing…" : "Refresh times"}
            </Button>
          </div>
        ) : days.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            <CalendarBlankIcon aria-hidden className="size-6" />
            No free times right now. Check back later.
          </div>
        ) : (
          <div
            role="group"
            data-tutorial="booking-times"
            aria-label="Free times"
            className="flex max-h-[26rem] flex-col gap-4 overflow-y-auto pr-1"
          >
            {days.map(([day, daySlots]) => (
              <div key={day} className="flex flex-col gap-2">
                <p className="text-sm font-medium text-muted-foreground">
                  {day}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {daySlots.map((slot) => {
                    const isSelected = slot.id === selectedId
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={isBooking}
                        onClick={() => {
                          setSelectedId(isSelected ? null : slot.id)
                          setBookingError(null)
                        }}
                        className={cn(
                          "flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60",
                          isSelected
                            ? "border-primary bg-primary/10"
                            : "hover:border-foreground/30 hover:bg-muted/50"
                        )}
                      >
                        <time
                          dateTime={slot.startsAt}
                          className="text-sm font-medium"
                        >
                          {timeFormat.format(new Date(slot.startsAt))}
                        </time>
                        <span className="text-xs text-muted-foreground">
                          {formatDuration(slot.durationMinutes)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {bookedSlot && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg bg-primary/10 p-3 text-sm"
          >
            <CheckCircleIcon
              aria-hidden
              weight="fill"
              className="mt-0.5 size-4 shrink-0 text-primary"
            />
            <p>
              Request sent for {describeSlot(bookedSlot)}. You&apos;ll be
              notified when the teacher confirms.
            </p>
          </div>
        )}
        {bookingError && (
          <p role="alert" className="text-sm text-destructive">
            {bookingError}
          </p>
        )}
      </CardContent>

      {bookable && !isOwn && availabilityError === null && days.length > 0 && (
        <CardFooter className="flex flex-col items-stretch gap-2">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {selected ? describeSlot(selected) : "No time picked yet."}
          </p>
          <Button
            type="button"
            disabled={!selected || isBooking || isAuthLoading}
            onClick={() => void requestBooking()}
          >
            {isBooking ? "Sending request…" : "Request this time"}
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}

export function LessonReviews({
  rating,
  reviews,
}: {
  rating: PublicResult<UserRating>
  reviews: PublicResult<UserReviewsPage>
}) {
  const timeZone = useTimeZone()
  const dateFormat = new Intl.DateTimeFormat("en", {
    timeZone,
    dateStyle: "medium",
  })

  return (
    <section className="flex flex-col gap-4" aria-labelledby="reviews-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="reviews-title" className="text-xl font-semibold">
          Reviews
        </h2>
        {rating.error === null &&
          rating.value.average !== null &&
          rating.value.count > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-2xl font-semibold">
                {rating.value.average.toFixed(1)}
              </span>
              <div className="flex flex-col">
                <StarRating value={rating.value.average} />
                <span className="text-xs text-muted-foreground">
                  {rating.value.count}{" "}
                  {rating.value.count === 1 ? "review" : "reviews"}
                </span>
              </div>
            </div>
          )}
      </div>

      {rating.error !== null && <SectionError code={rating.error} />}

      {reviews.error !== null ? (
        <SectionError code={reviews.error} />
      ) : reviews.value.content.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No reviews yet. Reviews appear after completed sessions.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {reviews.value.content.map((review) => (
            <li
              key={review.id}
              className="flex flex-col gap-2 rounded-lg border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/dashboard/people/${encodeURIComponent(review.reviewerId)}`}
                  className="flex min-w-0 items-center gap-2 font-medium underline-offset-4 hover:underline"
                >
                  <UserAvatar
                    size="sm"
                    userId={review.reviewerId}
                    avatarUrl={review.reviewerAvatarUrl}
                  />
                  <span className="truncate">{review.reviewerName}</span>
                </Link>
                <time
                  dateTime={review.createdAt}
                  className="shrink-0 text-xs text-muted-foreground"
                >
                  {dateFormat.format(new Date(review.createdAt))}
                </time>
              </div>
              <StarRating value={review.stars} />
              {review.comment && (
                <p className="text-sm leading-6 wrap-anywhere whitespace-pre-wrap">
                  {review.comment}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {reviews.error === null &&
        reviews.value.page.totalElements > reviews.value.content.length && (
          <p className="text-xs text-muted-foreground">
            Showing the latest {reviews.value.content.length} of{" "}
            {reviews.value.page.totalElements} reviews.
          </p>
        )}
      <p className="text-xs text-muted-foreground">
        The rating counts reviews the teacher received as a teacher and as a
        learner.
      </p>
    </section>
  )
}
