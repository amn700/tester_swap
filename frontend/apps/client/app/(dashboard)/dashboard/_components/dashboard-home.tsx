"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"

import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import {
  cancelBooking,
  confirmBooking,
  getMyBookings,
  type Booking,
  type MyBookings,
} from "@/lib/session-api"

import {
  CancelSessionDialog,
  canCancelBooking,
} from "../../_shared/components/cancel-session-dialog"
import { useNotificationEvent } from "../../_shared/components/notifications-provider"
import { useCompleteBooking } from "../../_shared/components/use-complete-booking"
import { AttentionCard } from "./attention-card"
import { ComingUpCard } from "./coming-up-card"
import {
  DASHBOARD_CARD,
  getUpcomingSessions,
  getWaitingRequests,
} from "./home-data"
import { NextSessionCard } from "./next-session-card"
import { RecommendedCard } from "./recommended-card"
import { TutorialCard } from "./tutorial-card"

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    return `The booking request failed (${error.code}). Try again.`
  }

  return "Couldn’t reach SkillSwap. Check your connection and try again."
}

function updateBooking(bookings: MyBookings, updated: Booking): MyBookings {
  return {
    learning: bookings.learning.map((booking) =>
      booking.id === updated.id ? updated : booking
    ),
    teaching: bookings.teaching.map((booking) =>
      booking.id === updated.id ? updated : booking
    ),
  }
}

export function DashboardHome() {
  const router = useRouter()
  const { accessToken, currentUser, isLoading: isAuthLoading } = useAuth()
  const [bookings, setBookings] = useState<MyBookings | null>(null)
  const [isFetching, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [pendingBookingId, setPendingBookingId] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<
    "confirm" | "cancel" | null
  >(null)
  const [retryCount, setRetryCount] = useState(0)
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null)
  const [isCancelOpen, setIsCancelOpen] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const { complete, pendingId: completingId } = useCompleteBooking({
    onStale: () => setRetryCount((count) => count + 1),
  })

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (isAuthLoading) {
      return
    }

    const controller = new AbortController()
    setIsLoading(true)
    setLoadError(null)

    getMyBookings(accessToken, controller.signal)
      .then(setBookings)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(describeError(error))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [accessToken, isAuthLoading, retryCount])

  useNotificationEvent(
    ({ parsed }) =>
      parsed.kind === "booking" && parsed.type !== "BOOKING_REVIEWED",
    () => setRetryCount((count) => count + 1)
  )

  const isLoading = isFetching && bookings === null

  const currentDate = useMemo(() => new Date(now), [now])
  const upcomingSessions = useMemo(
    () => (bookings ? getUpcomingSessions(bookings, currentDate) : []),
    [bookings, currentDate]
  )
  const waitingRequests = useMemo(
    () => (bookings ? getWaitingRequests(bookings.teaching, currentDate) : []),
    [bookings, currentDate]
  )
  const nextSession = upcomingSessions[0]

  function askToCancel(booking: Booking) {
    setCancelTarget(booking)
    setIsCancelOpen(true)
  }

  async function handleComplete(booking: Booking) {
    const updated = await complete(booking)
    if (!updated) return
    setBookings((current) =>
      current ? updateBooking(current, updated) : current
    )
    router.push(`/dashboard/sessions/${encodeURIComponent(updated.id)}`)
  }

  async function handleBookingAction(
    bookingId: string,
    action: "confirm" | "cancel"
  ) {
    if (!accessToken) return

    setPendingBookingId(bookingId)
    setPendingAction(action)
    setActionError(null)

    try {
      const updated =
        action === "confirm"
          ? await confirmBooking(bookingId, accessToken)
          : await cancelBooking(bookingId, accessToken)
      setBookings((current) =>
        current ? updateBooking(current, updated) : current
      )
    } catch (error) {
      setActionError(describeError(error))
    } finally {
      setPendingBookingId(null)
      setPendingAction(null)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">
        Welcome to SkillSwap
      </h1>

      {bookings && <TutorialCard hasBooked={bookings.learning.length > 0} />}

      {actionError && (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      )}

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          <div className="order-1 min-w-0 lg:order-none">
            {loadError ? (
              <Card role="alert" className={DASHBOARD_CARD}>
                <CardContent className="flex flex-col gap-3">
                  <p>{loadError}</p>
                  <Button
                    variant="outline"
                    className="w-fit"
                    onClick={() => setRetryCount((count) => count + 1)}
                  >
                    Retry
                  </Button>
                </CardContent>
              </Card>
            ) : isLoading ? (
              <Card className={DASHBOARD_CARD}>
                <CardContent>
                  <p role="status">Loading bookings…</p>
                </CardContent>
              </Card>
            ) : (
              <NextSessionCard
                session={nextSession}
                now={now}
                onCancel={
                  nextSession && canCancelBooking(nextSession.booking, now)
                    ? () => askToCancel(nextSession.booking)
                    : undefined
                }
                onComplete={
                  nextSession &&
                  nextSession.booking.teacherId === currentUser?.id &&
                  now >= Date.parse(nextSession.booking.startsAt)
                    ? () => void handleComplete(nextSession.booking)
                    : undefined
                }
                isCompleting={completingId !== null}
              />
            )}
          </div>
          <div className="order-3 min-w-0 empty:hidden lg:order-none">
            {bookings && !isLoading && !loadError ? (
              upcomingSessions.length > 0 && (
                <ComingUpCard
                  sessions={upcomingSessions.slice(1, 4)}
                  onCancel={(session) => askToCancel(session.booking)}
                />
              )
            ) : (
              <Card className={DASHBOARD_CARD}>
                <CardContent>
                  <p className="font-medium">Coming up</p>
                  <p className="text-muted-foreground">
                    {isLoading
                      ? "Loading upcoming sessions…"
                      : "Sign in or retry to load your upcoming sessions."}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          {!isLoading && !loadError && (
            <div className="order-2 min-w-0 lg:order-none">
              <AttentionCard
                items={waitingRequests}
                pendingBookingId={pendingBookingId}
                pendingAction={pendingAction}
                onConfirm={(bookingId) =>
                  void handleBookingAction(bookingId, "confirm")
                }
                onCancel={(bookingId) =>
                  void handleBookingAction(bookingId, "cancel")
                }
              />
            </div>
          )}
          <div className="order-4 min-w-0 lg:order-none">
            <RecommendedCard />
          </div>
        </div>
      </div>

      <CancelSessionDialog
        booking={cancelTarget}
        open={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        onCancelled={(updated) =>
          setBookings((current) =>
            current ? updateBooking(current, updated) : current
          )
        }
        onStale={() => setRetryCount((count) => count + 1)}
      />
    </div>
  )
}
