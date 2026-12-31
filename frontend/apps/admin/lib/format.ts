import { ApiError } from "./api-client"

const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
})
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" })
const day = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

export const formatDateTime = (value: string) => dateTime.format(new Date(value))
export const formatDate = (value: string) => date.format(new Date(value))
export const formatDay = (value: string) => day.format(new Date(`${value}T00:00:00Z`))

export function formatCategory(category: string) {
  const words = category.toLowerCase().replaceAll("_", " ")
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function formatRole(role: string) {
  return role === "ADMIN" ? "Administrator" : role === "MODERATOR" ? "Moderator" : "Member"
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  )
}

const MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: "Your session ended. Sign in again.",
  FORBIDDEN: "Your role can’t do this.",
  USER_NOT_FOUND: "This member no longer exists.",
  CANNOT_TARGET_SELF: "You can’t do this to your own account.",
  ADMIN_IS_PROTECTED: "The administrator account can’t be changed here.",
  ADMIN_ROLE_RESERVED: "There is only one administrator: the role can’t be given.",
  MODERATOR_CANNOT_TARGET_STAFF: "Moderators can only act on regular members.",
  INVALID_PARAMETER: "One of the filters is invalid.",
}

export function describeError(error: unknown) {
  if (error instanceof ApiError) {
    return MESSAGES[error.code] ?? `The request failed (${error.code}). Try again.`
  }
  if (error instanceof TypeError) {
    return "Couldn’t reach SkillSwap. Check your connection and try again."
  }
  return "Something went wrong. Try again."
}
