"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import {
  getMyBookings,
  isLabBookingOpen,
  type Booking,
} from "@/lib/session-api"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { getRoomHref } from "../_shared/components/booking-actions"

export default function LabPage() {
  const { accessToken, currentUser, isLoading } = useAuth()
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(0)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    setNow(Date.now())
    if (isLoading) return
    if (!accessToken) {
      setBookings(null)
      setError("Sign in to view your booked sessions.")
      return
    }

    const controller = new AbortController()
    setBookings(null)
    setError(null)
    getMyBookings(accessToken, controller.signal)
      .then(({ learning, teaching }) => {
        const unique = new Map(
          [...learning, ...teaching].map((booking) => [booking.id, booking])
        )
        setBookings(
          [...unique.values()]
            .filter((booking) => booking.status === "CONFIRMED")
            .sort(
              (left, right) =>
                Date.parse(left.startsAt) - Date.parse(right.startsAt)
            )
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Could not load your sessions. Please try again.")
        }
      })

    return () => controller.abort()
  }, [accessToken, isLoading, reload])

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6 md:p-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Session lab</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Choose a confirmed session to open its shared room. The room becomes
          available when the session starts.
        </p>
      </header>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {bookings === null && !error && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading your booked sessions…
        </p>
      )}

      {bookings?.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>No confirmed sessions</CardTitle>
            <CardDescription>
              The lab opens only for a confirmed booking.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              render={<Link href="/dashboard/calendar" />}
              nativeButton={false}
            >
              View calendar
            </Button>
          </CardContent>
        </Card>
      )}

      {bookings && bookings.length > 0 && (
        <section aria-label="Confirmed sessions" className="grid gap-3">
          {bookings.map((booking) => {
            const joinable = now > 0 && isLabBookingOpen(booking, now)
            const partnerName =
              currentUser?.id === booking.teacherId
                ? booking.learnerName
                : booking.teacherName

            return (
              <Card key={booking.id}>
                <CardHeader className="min-w-0 gap-1 wrap-anywhere">
                  <CardTitle className="text-base">
                    {booking.lessonTitle}
                  </CardTitle>
                  <CardDescription>
                    With {partnerName},{" "}
                    {new Date(booking.startsAt).toLocaleString()}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    {joinable
                      ? "Session in progress"
                      : "The room opens at the scheduled start time."}
                  </p>
                  {joinable ? (
                    <Button
                      render={<Link href={getRoomHref(booking)} />}
                      nativeButton={false}
                    >
                      Open session room
                    </Button>
                  ) : (
                    <Button disabled variant="outline">
                      Not started
                    </Button>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </section>
      )}

      <Button
        variant="outline"
        className="w-fit"
        onClick={() => setReload((current) => current + 1)}
        disabled={bookings === null && !error}
      >
        Refresh sessions
      </Button>
    </main>
  )
}
