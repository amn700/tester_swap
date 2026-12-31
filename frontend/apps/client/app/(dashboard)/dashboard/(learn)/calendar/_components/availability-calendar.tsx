"use client"

import { useState } from "react"
import { Badge } from "@workspace/ui/components/badge"
import type { CalendarView } from "@workspace/ui/components/reui/event-calendar/event-calendar-types"

import CalendarHeader from "./calendar-header"
import CalendarProvider from "./calendar-provider"
import { CalendarSystem } from "./event-calendar"
import { SLOT_COLORS } from "../_lib/calendar-model"

const LEGEND: { label: string; color: string }[] = [
  { label: "Available", color: SLOT_COLORS.availability },
  { label: "Teaching", color: SLOT_COLORS.teaching },
  { label: "Learning", color: SLOT_COLORS.learning },
  { label: "Not used", color: SLOT_COLORS.unused },
]

function isPhone() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 767px)").matches
  )
}

export function AvailabilityCalendar() {
  const [defaultView] = useState<CalendarView>(() =>
    isPhone() ? "day" : "week"
  )

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <ul
        aria-label="Calendar key"
        className="flex shrink-0 flex-wrap items-center gap-2"
      >
        {LEGEND.map(({ label, color }) => (
          <li key={label}>
            <Badge variant="outline" className="h-7 gap-1.5 px-2.5">
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ background: color }}
              />
              {label}
            </Badge>
          </li>
        ))}
      </ul>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <CalendarProvider
          defaultView={defaultView}
          className="min-h-0 flex-1 gap-3"
        >
          <CalendarHeader />
          <CalendarSystem />
        </CalendarProvider>
      </div>
    </div>
  )
}
