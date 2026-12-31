"use client"

import { useEventCalendarNavigation } from "@workspace/ui/components/reui/event-calendar/event-calendar"
import {
  EventCalendarNavNext,
  EventCalendarNavPrev,
  EventCalendarNavToday,
  EventCalendarTitle,
  EventCalendarViewSwitcher,
} from "@workspace/ui/components/reui/event-calendar/event-calendar-nav"

import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"

export default function CalendarHeader() {
  const { isToday } = useEventCalendarNavigation()

  return (
    <div className="flex w-full shrink-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-border bg-card p-3 max-sm:gap-x-2">
      <ButtonGroup>
        <EventCalendarNavPrev className="rounded-e-none" />
        <ButtonGroupSeparator />
        <EventCalendarNavNext className="rounded-s-none" />
      </ButtonGroup>
      <EventCalendarTitle className="text-lg font-bold max-sm:order-first max-sm:w-full max-sm:text-base" />
      {!isToday && <EventCalendarNavToday>Back to today</EventCalendarNavToday>}
      <EventCalendarViewSwitcher className="ml-auto" />
    </div>
  )
}
