"use client"

import { CalendarBlankIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

import { useNow } from "@workspace/ui/components/reui/event-calendar/event-calendar-time-grid"

import type { MySlot } from "@/lib/calendar-api"

import { useAvailability } from "../../../../_shared/components/availability-provider"
import { formatDateTimeRange } from "../../../_components/home-data"
import { AvailabilityCalendar } from "../../calendar/_components/availability-calendar"
import { effectiveState } from "../../calendar/_lib/calendar-model"

const SHOWN_SLOTS = 4

export function useFreeSlots(): MySlot[] | null {
  const { slots } = useAvailability()
  const now = useNow().getTime()
  return (
    slots?.filter(
      (slot) => effectiveState(slot, undefined, now) === "AVAILABLE"
    ) ?? null
  )
}

export function LessonAvailability({ onEdit }: { onEdit: () => void }) {
  const { error, reload } = useAvailability()
  const freeSlots = useFreeSlots()

  return (
    <div data-tutorial="lesson-availability" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">Your availability</h3>
        <p className="text-sm text-muted-foreground">
          Learners book the open time slots in your calendar.
        </p>
      </div>
      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">
            Could not load your availability.
          </p>
          <Button type="button" variant="outline" onClick={() => void reload()}>
            Retry
          </Button>
        </div>
      ) : !freeSlots ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading your availability…
        </p>
      ) : freeSlots.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No open times yet. Learners can’t book until you add one.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <ul className="flex flex-wrap gap-2" aria-label="Open time slots">
            {freeSlots.slice(0, SHOWN_SLOTS).map((slot) => (
              <li
                key={slot.id}
                className="rounded-md border border-border px-3 py-2 text-sm"
              >
                {formatDateTimeRange(slot.startsAt, slot.endsAt)}
              </li>
            ))}
          </ul>
          {freeSlots.length > SHOWN_SLOTS && (
            <p className="text-sm text-muted-foreground">
              and {freeSlots.length - SHOWN_SLOTS} more
            </p>
          )}
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        className="h-10 w-fit bg-transparent"
        onClick={onEdit}
      >
        <CalendarBlankIcon />
        Edit availability
      </Button>
    </div>
  )
}

export function AvailabilityDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName="bg-black/40 supports-backdrop-filter:backdrop-blur-sm"
        className="flex h-[calc(100dvh-2rem)] max-h-[60rem] flex-col gap-4 p-4 sm:max-w-[min(80rem,calc(100%-3rem))] sm:p-6"
      >
        <DialogHeader className="shrink-0 pr-10">
          <DialogTitle className="text-lg font-semibold">
            Your availability
          </DialogTitle>
          <DialogDescription>
            Select a time to open it for booking, or an open slot to change it.
            Your lesson stays as you left it.
          </DialogDescription>
        </DialogHeader>
        <AvailabilityCalendar />
      </DialogContent>
    </Dialog>
  )
}
