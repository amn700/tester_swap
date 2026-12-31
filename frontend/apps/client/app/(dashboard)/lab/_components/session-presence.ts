import "@/lib/zod-config"
import { z } from "zod"

export const PRESENCE_PING = "session-presence-ping"
export const PRESENCE_PONG = "session-presence-pong"
export const PRESENCE_PING_INTERVAL_MS = 3_000
export const PRESENCE_TIMEOUT_MS = 6_000
export const RECONNECT_GRACE_MS = 3 * 60_000

const sessionPresenceSchema = z.object({
  type: z.enum([PRESENCE_PING, PRESENCE_PONG]),
  id: z.string(),
})

export type SessionPresenceMessage = z.infer<typeof sessionPresenceSchema>

export function parseSessionPresenceMessage(
  value: unknown
): SessionPresenceMessage | null {
  return sessionPresenceSchema.safeParse(value).data ?? null
}

export function hasPeerTimedOut(
  startedAt: number,
  lastResponseAt: number | null,
  now: number
) {
  return now - (lastResponseAt ?? startedAt) >= PRESENCE_TIMEOUT_MS
}
