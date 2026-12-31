import type { SessionKind } from "@workspace/ui/components/session-badge"
import type { Booking, MyBookings } from "@/lib/session-api"

export const DASHBOARD_CARD = "[--card-spacing:--spacing(5)] text-sm/relaxed"

export interface DashboardSession {
  booking: Booking
  kind: SessionKind
  partnerId: string
  partnerName: string
  partnerAvatarUrl: string | null
}

function isFutureBooking(booking: Booking, now: number) {
  const startsAt = new Date(booking.startsAt).getTime()
  return Number.isFinite(startsAt) && startsAt > now
}

function isNotOver(booking: Booking, now: number) {
  const endsAt = new Date(booking.endsAt).getTime()
  return Number.isFinite(endsAt) && endsAt > now
}

function toDashboardSession(
  booking: Booking,
  kind: SessionKind
): DashboardSession {
  return {
    booking,
    kind,
    ...(kind === "teaching"
      ? {
          partnerId: booking.learnerId,
          partnerName: booking.learnerName,
          partnerAvatarUrl: booking.learnerAvatarUrl,
        }
      : {
          partnerId: booking.teacherId,
          partnerName: booking.teacherName,
          partnerAvatarUrl: booking.teacherAvatarUrl,
        }),
  }
}

export function getUpcomingSessions(
  bookings: MyBookings,
  now = new Date()
): DashboardSession[] {
  const nowTime = now.getTime()

  return [
    ...bookings.teaching.map((booking) =>
      toDashboardSession(booking, "teaching")
    ),
    ...bookings.learning.map((booking) =>
      toDashboardSession(booking, "learning")
    ),
  ]
    .filter(
      ({ booking }) =>
        booking.status === "CONFIRMED" && isNotOver(booking, nowTime)
    )
    .sort(
      (a, b) =>
        new Date(a.booking.startsAt).getTime() -
        new Date(b.booking.startsAt).getTime()
    )
}

export function getWaitingRequests(
  bookings: Booking[],
  now = new Date()
): DashboardSession[] {
  const nowTime = now.getTime()

  return bookings
    .filter(
      (booking) =>
        booking.status === "REQUESTED" && isFutureBooking(booking, nowTime)
    )
    .map((booking) => toDashboardSession(booking, "teaching"))
    .sort(
      (a, b) =>
        new Date(a.booking.startsAt).getTime() -
        new Date(b.booking.startsAt).getTime()
    )
}

export function isToday(date: Date, now = new Date()) {
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}

export function formatDateTimeRange(startsAt: string, endsAt: string) {
  const start = new Date(startsAt)
  const end = new Date(endsAt)
  const date = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(start)
  const time = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })

  if (start.toDateString() === end.toDateString()) {
    return `${date}, ${time.format(start)}–${time.format(end)}`
  }

  return `${date}, ${time.format(start)} – ${new Intl.DateTimeFormat(
    undefined,
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }
  ).format(end)}`
}
