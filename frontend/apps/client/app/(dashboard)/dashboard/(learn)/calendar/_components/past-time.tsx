"use client"

import {
  getDayKey,
  zonedStartOfDay,
} from "@workspace/ui/components/reui/event-calendar/event-calendar-lib"
import { useNow } from "@workspace/ui/components/reui/event-calendar/event-calendar-time-grid"

const QUARTER_HOUR = 15 * 60_000

export const PAST_DAY_CLASS = "bg-muted/75 cursor-not-allowed"

export function isPastDay(day: Date, timeZone: string) {
  return getDayKey(day, timeZone) < getDayKey(new Date(), timeZone)
}

export function isPastStart(start: Date) {
  return start.getTime() + QUARTER_HOUR <= Date.now()
}

export function PastHoursOverlay({
  day,
  timeZone,
  boundsStartMin,
  boundsEndMin,
}: {
  day: Date
  timeZone: string
  boundsStartMin: number
  boundsEndMin: number
}) {
  const now = useNow()
  if (getDayKey(day, timeZone) !== getDayKey(now, timeZone)) {
    return null
  }

  const nowMin = Math.min(
    Math.floor(
      (now.getTime() - zonedStartOfDay(now, timeZone).getTime()) / 60_000
    ),
    boundsEndMin
  )
  if (nowMin <= boundsStartMin) {
    return null
  }

  return (
    <div
      data-slot="past-hours"
      className="absolute inset-x-0 top-0 bg-muted/75"
      style={{
        height: `calc(var(--ec-hour-height) * ${(nowMin - boundsStartMin) / 60})`,
      }}
    />
  )
}
