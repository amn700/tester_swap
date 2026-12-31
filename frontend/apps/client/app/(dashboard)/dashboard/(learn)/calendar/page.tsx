import { AvailabilityProvider } from "../../../_shared/components/availability-provider"

import { AvailabilityCalendar } from "./_components/availability-calendar"

export default function CalendarPage() {
  return (
    <div className="flex h-[calc(100svh-5rem)] min-h-[36rem] min-w-0 flex-none flex-col gap-4">
      <div className="flex shrink-0 flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Calendar</h1>
        <p className="text-muted-foreground">
          Manage your availability and keep track of your sessions.
        </p>
      </div>
      <AvailabilityProvider>
        <AvailabilityCalendar />
      </AvailabilityProvider>
    </div>
  )
}
