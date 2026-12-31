import type { ParsedNotification } from "./notification-api"

export type OriginContext = {
  myLessonIds: ReadonlySet<string> | null
}

export function isOwnAction(
  notification: ParsedNotification,
  context: OriginContext
): boolean {
  switch (notification.kind) {
    case "slot":
      return true
    case "lesson":
      if (notification.type !== "LESSON_PAUSED") return true
      return context.myLessonIds?.has(notification.lessonId) ?? false
    default:
      return false
  }
}
