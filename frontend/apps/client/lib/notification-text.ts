import type { ParsedNotification } from "./notification-api"

export type NotificationIcon =
  | "bell"
  | "calendar-plus"
  | "calendar-check"
  | "calendar-x"
  | "hourglass"
  | "check"
  | "star"
  | "pause"

export type NotificationText = {
  icon: NotificationIcon
  text: string
  href?: string
}

export type BookingNames = {
  lessonTitle: string
  teacherId: string
  teacherName: string
  learnerName: string
}

const sessionHref = (bookingId: string) =>
  `/dashboard/sessions/${encodeURIComponent(bookingId)}`
const lessonHref = (lessonId: string) =>
  `/dashboard/lessons/${encodeURIComponent(lessonId)}`

export function describeNotification(
  parsed: ParsedNotification,
  names: BookingNames | null,
  myUserId: string | null
): NotificationText {
  if (parsed.kind === "booking") {
    const href = sessionHref(parsed.bookingId)
    const lesson = names?.lessonTitle
    const iTeach = names !== null && names.teacherId === myUserId
    const other = names ? (iTeach ? names.learnerName : names.teacherName) : null

    switch (parsed.type) {
      case "BOOKING_REQUESTED":
        return {
          icon: "calendar-plus",
          text:
            names && lesson
              ? `${names.learnerName} wants to book ${lesson}`
              : "New booking request",
          href,
        }
      case "BOOKING_CONFIRMED":
        return {
          icon: "calendar-check",
          text:
            names && lesson
              ? `${names.teacherName} confirmed ${lesson}`
              : "Your booking was confirmed",
          href,
        }
      case "BOOKING_CANCELLED":
        return {
          icon: "calendar-x",
          text:
            other && lesson
              ? `${other} cancelled ${lesson}`
              : "A booking was cancelled",
          href,
        }
      case "BOOKING_EXPIRED":
        return {
          icon: "hourglass",
          text: lesson
            ? `Your request for ${lesson} expired`
            : "Your booking request expired",
          href: parsed.lessonId ? lessonHref(parsed.lessonId) : href,
        }
      case "BOOKING_COMPLETED":
        return {
          icon: "check",
          text: lesson
            ? `${lesson} is done. Leave a review`
            : "Your session is done. Leave a review",
          href,
        }
      case "BOOKING_REVIEWED":
        return {
          icon: "star",
          text: parsed.stars
            ? `You got a ${parsed.stars}-star review`
            : "You got a review",
          href,
        }
    }
  }

  if (parsed.kind === "lesson" && parsed.type === "LESSON_PAUSED") {
    return {
      icon: "pause",
      text: `${parsed.title} was paused by its teacher`,
      href: lessonHref(parsed.lessonId),
    }
  }

  return { icon: "bell", text: "You have a new notification" }
}
