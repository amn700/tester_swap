"use client"

import { useIsIdle } from "@/hooks/use-activity-status"
import type { PresenceStatus } from "@/lib/presence"

import { useRealtime } from "./realtime-provider"

export function useMyPresence(): PresenceStatus {
  const { isConnected } = useRealtime()
  const isIdle = useIsIdle()
  if (!isConnected) return "offline"
  return isIdle ? "away" : "online"
}
