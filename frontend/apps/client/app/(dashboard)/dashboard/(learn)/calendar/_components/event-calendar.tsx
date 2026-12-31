"use client"

import { EventCalendarContent } from "@workspace/ui/components/reui/event-calendar/event-calendar-content"
import {
  EventCalendarDayView,
  EventCalendarWeekView,
} from "@workspace/ui/components/reui/event-calendar/event-calendar-time-grid"

const VIEWS = {
  week: () => <EventCalendarWeekView showAllDay={false} />,
  day: () => <EventCalendarDayView showAllDay={false} />,
}

export function CalendarSystem() {
  return (
    <EventCalendarContent
      components={VIEWS}
      className="min-h-0 flex-1 rounded-md border"
    />
  )
}
