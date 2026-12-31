import { apiRequest, apiRequestNoContent } from "./api-client"
import type { Page } from "./discover-api"

export const NOTIFICATION_TYPES = [
  "BOOKING_REQUESTED",
  "BOOKING_CONFIRMED",
  "BOOKING_CANCELLED",
  "BOOKING_EXPIRED",
  "BOOKING_COMPLETED",
  "BOOKING_REVIEWED",
  "FRIEND_REQUESTED",
  "FRIEND_ACCEPTED",
  "LESSON_CREATED",
  "LESSON_UPDATED",
  "LESSON_PAUSED",
  "LESSON_DELETED",
  "SLOT_ADDED",
  "SLOT_DELETED",
  "SLOT_MOVED",
] as const

export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export interface AppNotification {
  id: string
  type: string
  payload: string
  createdAt: string
  readAt: string | null
}

export type BookingType = Extract<NotificationType, `BOOKING_${string}`>
export type FriendType = Extract<NotificationType, `FRIEND_${string}`>
export type LessonType = Extract<NotificationType, `LESSON_${string}`>
export type SlotType = Extract<NotificationType, `SLOT_${string}`>

export type ParsedNotification =
  | {
      kind: "booking"
      type: BookingType
      bookingId: string
      lessonId?: string
      stars?: number
    }
  | { kind: "friend"; type: FriendType; userId: string; requestId: string }
  | {
      kind: "lesson"
      type: LessonType
      lessonId: string
      title: string
      change?: "EDITED" | "PUBLISHED"
    }
  | {
      kind: "slot"
      type: SlotType
      slotId: string
      startsAt: string
      endsAt: string
      previous?: { slotId: string; startsAt: string; endsAt: string }
    }
  | { kind: "unknown"; type: string }

export function isNotificationType(type: string): type is NotificationType {
  return (NOTIFICATION_TYPES as readonly string[]).includes(type)
}

function readObject(payload: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(payload)
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

const text = (value: unknown) =>
  typeof value === "string" && value.length > 0 ? value : undefined

export function parsePayload(
  notification: Pick<AppNotification, "type" | "payload">
): ParsedNotification {
  const { type } = notification
  const unknown = { kind: "unknown", type } as const
  if (!isNotificationType(type)) return unknown

  const fields = readObject(notification.payload)

  if (type.startsWith("BOOKING_")) {
    const bookingId = text(fields.bookingId)
    if (!bookingId) return unknown
    const stars = fields.stars
    return {
      kind: "booking",
      type: type as BookingType,
      bookingId,
      lessonId: text(fields.lessonId),
      stars:
        typeof stars === "number" && stars >= 1 && stars <= 5
          ? stars
          : undefined,
    }
  }

  if (type.startsWith("FRIEND_")) {
    const userId = text(fields.userId)
    const requestId = text(fields.requestId)
    if (!userId || !requestId) return unknown
    return { kind: "friend", type: type as FriendType, userId, requestId }
  }

  if (type.startsWith("LESSON_")) {
    const lessonId = text(fields.lessonId)
    if (!lessonId) return unknown
    const change = fields.change
    return {
      kind: "lesson",
      type: type as LessonType,
      lessonId,
      title: text(fields.title) ?? "Your lesson",
      change: change === "EDITED" || change === "PUBLISHED" ? change : undefined,
    }
  }

  const slotId = text(fields.slotId)
  const startsAt = text(fields.startsAt)
  const endsAt = text(fields.endsAt)
  if (!slotId || !startsAt || !endsAt) return unknown
  const previousSlotId = text(fields.previousSlotId)
  const previousStartsAt = text(fields.previousStartsAt)
  const previousEndsAt = text(fields.previousEndsAt)
  return {
    kind: "slot",
    type: type as SlotType,
    slotId,
    startsAt,
    endsAt,
    previous:
      previousSlotId && previousStartsAt && previousEndsAt
        ? {
            slotId: previousSlotId,
            startsAt: previousStartsAt,
            endsAt: previousEndsAt,
          }
        : undefined,
  }
}

export const NOTIFICATION_PAGE_SIZE = 20

export function getNotifications(
  accessToken: string,
  page = 0
): Promise<Page<AppNotification>> {
  return apiRequest<Page<AppNotification>>(
    `/notifications?page=${page}&size=${NOTIFICATION_PAGE_SIZE}`,
    { accessToken }
  )
}

export function getUnreadCount(accessToken: string): Promise<number> {
  return apiRequest<number>("/notifications/unread-count", { accessToken })
}

export function markNotificationRead(
  notificationId: string,
  accessToken: string
): Promise<void> {
  return apiRequestNoContent(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: "POST", accessToken }
  )
}

export function markAllNotificationsRead(accessToken: string): Promise<void> {
  return apiRequestNoContent("/notifications/read-all", {
    method: "POST",
    accessToken,
  })
}
