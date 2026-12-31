import type { Booking } from "@/lib/session-api"

export function getRoomHref(booking: Booking) {
  return `/lab/video?bookingId=${encodeURIComponent(booking.id)}`
}

export function getRoomOpensAt(booking: Booking) {
  return new Date(booking.startsAt)
}

export type BookingActions = {
  confirm: boolean
  decline: boolean
  cancel: boolean
  joinRoom: boolean
  markDone: boolean
  review: boolean
}

export function isExpired(booking: Booking) {
  return (
    booking.status === "CANCELLED" &&
    booking.cancelledAt !== null &&
    Date.parse(booking.cancelledAt) >= Date.parse(booking.startsAt)
  )
}

export function getStatusLabel(booking: Booking) {
  switch (booking.status) {
    case "REQUESTED":
      return "Requested"
    case "CONFIRMED":
      return "Confirmed"
    case "COMPLETED":
      return "Completed"
    case "CANCELLED":
      return isExpired(booking) ? "Expired" : "Cancelled"
  }
}

export function getPartner(booking: Booking, meId: string | undefined) {
  const isTeacher = meId === booking.teacherId
  return isTeacher
    ? {
        isTeacher,
        id: booking.learnerId,
        name: booking.learnerName,
        avatarUrl: booking.learnerAvatarUrl,
      }
    : {
        isTeacher,
        id: booking.teacherId,
        name: booking.teacherName,
        avatarUrl: booking.teacherAvatarUrl,
      }
}

export function getBookingActions(
  booking: Booking,
  meId: string | undefined,
  hasMyReview: boolean | null,
  now = Date.now()
): BookingActions {
  const isTeacher = meId === booking.teacherId
  const started = now >= Date.parse(booking.startsAt)
  const requested = booking.status === "REQUESTED" && !started
  const confirmed = booking.status === "CONFIRMED"

  return {
    confirm: requested && isTeacher,
    decline: requested && isTeacher,
    cancel: (requested && !isTeacher) || (confirmed && !started),
    joinRoom: confirmed && now >= getRoomOpensAt(booking).getTime(),
    markDone: confirmed && started && isTeacher,
    review: booking.status === "COMPLETED" && hasMyReview === false,
  }
}
