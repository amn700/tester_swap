import type { PresenceStatus } from "@workspace/ui/components/user-avatar"

export type { PresenceStatus }

export const AWAY_AFTER_MS = 5 * 60_000

export const PRESENCE_LABELS: Record<PresenceStatus, string> = {
  online: "Online",
  away: "Away",
  offline: "Offline",
}

export function friendPresence(friend: { online: boolean }): PresenceStatus {
  return friend.online ? "online" : "offline"
}
