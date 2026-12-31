import type { CalendarEvent } from "@workspace/ui/components/reui/event-calendar/event-calendar-types"

import { ApiError } from "@/lib/api-client"
import {
  MAX_SLOT_MINUTES,
  MIN_SLOT_MINUTES,
  type MySlot,
  type SlotState,
} from "@/lib/calendar-api"
import type { Booking, MyBookings } from "@/lib/session-api"

export type CalendarSlotType = "availability" | "unused" | "teaching" | "learning"

export type CalendarSlotData = {
  type: CalendarSlotType
  slot?: MySlot
  booking?: Booking
}

export type CalendarBlock = CalendarEvent<CalendarSlotData>

export const SLOT_COLORS: Record<CalendarSlotType, string> = {
  availability: "var(--color-open)",
  teaching: "var(--color-teaching)",
  learning: "var(--color-learning)",
  unused: "var(--muted-foreground)",
}

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

export const RECONCILE_BACKOFF_MS = [2_000, 5_000, 15_000] as const

export const RECONCILE_MARGIN_MS = 500

const time = (value: string) => Date.parse(value)

export function rangeKey(item: { startsAt: string; endsAt: string }) {
  return `${time(item.startsAt)}|${time(item.endsAt)}`
}

function holdsSlot(booking: Booking) {
  return booking.status !== "CANCELLED"
}

export function effectiveState(
  slot: MySlot,
  booking: Booking | undefined,
  now: number
): SlotState {
  const started =
    now >= time(slot.startsAt) ||
    slot.state === "IN_SESSION" ||
    slot.state === "UNUSED"

  if (booking && holdsSlot(booking)) {
    if (!started) return "BOOKED"
    return booking.status === "CONFIRMED" || booking.status === "COMPLETED"
      ? "IN_SESSION"
      : "UNUSED"
  }

  const free = slot.state === "AVAILABLE" || slot.state === "UNUSED"
  if (!started) return free ? "AVAILABLE" : "BOOKED"
  return free ? "UNUSED" : "IN_SESSION"
}

export function isShownWithoutSlot(booking: Booking, now: number) {
  if (booking.status === "CONFIRMED") return time(booking.endsAt) > now
  return booking.status === "REQUESTED" && time(booking.startsAt) > now
}

export function sessionBlocks(
  id: string,
  title: string,
  color: string,
  data: CalendarSlotData,
  startsAt: string,
  endsAt: string
): CalendarBlock[] {
  return [
    {
      id,
      title,
      start: new Date(time(startsAt)),
      end: new Date(time(endsAt)),
      color,
      readOnly: true,
      draggable: false,
      resizable: false,
      data,
    },
  ]
}

export function sessionTitle(
  side: "teaching" | "learning",
  booking: Booking | undefined
) {
  const kind = booking?.status === "REQUESTED" ? "request" : "session"
  return `${side === "teaching" ? "Teaching" : "Learning"} ${kind}`
}

export function buildCalendar(
  slots: readonly MySlot[],
  bookings: Pick<MyBookings, "teaching" | "learning">,
  now: number
): CalendarBlock[] {
  const teachingByRange = new Map<string, Booking>()
  for (const booking of bookings.teaching) {
    const key = rangeKey(booking)
    const current = teachingByRange.get(key)
    if (!current || (!holdsSlot(current) && holdsSlot(booking))) {
      teachingByRange.set(key, booking)
    }
  }

  const drawn = new Set<string>()
  const blocks: CalendarBlock[] = []

  for (const slot of slots) {
    if (time(slot.endsAt) <= now) continue

    const booking = teachingByRange.get(rangeKey(slot))
    if (booking) drawn.add(booking.id)
    const state = effectiveState(slot, booking, now)

    if (state === "AVAILABLE") {
      blocks.push({
        id: `availability-${slot.id}`,
        title: "Available",
        start: new Date(slot.startsAt),
        end: new Date(slot.endsAt),
        color: SLOT_COLORS.availability,
        data: { type: "availability", slot },
      })
    } else if (state === "UNUSED") {
      blocks.push({
        id: `unused-${slot.id}`,
        title: "Not used",
        start: new Date(slot.startsAt),
        end: new Date(slot.endsAt),
        color: SLOT_COLORS.unused,
        readOnly: true,
        draggable: false,
        resizable: false,
        data: { type: "unused", slot },
      })
    } else {
      const live = booking && holdsSlot(booking) ? booking : undefined
      blocks.push(
        ...sessionBlocks(
          `teaching-${slot.id}`,
          sessionTitle("teaching", live),
          SLOT_COLORS.teaching,
          { type: "teaching", slot, booking: live },
          slot.startsAt,
          slot.endsAt
        )
      )
    }
  }

  for (const booking of bookings.teaching) {
    if (drawn.has(booking.id) || !isShownWithoutSlot(booking, now)) continue
    drawn.add(booking.id)
    blocks.push(
      ...sessionBlocks(
        `teaching-booking-${booking.id}`,
        sessionTitle("teaching", booking),
        SLOT_COLORS.teaching,
        { type: "teaching", booking },
        booking.startsAt,
        booking.endsAt
      )
    )
  }

  for (const booking of bookings.learning) {
    if (!isShownWithoutSlot(booking, now)) continue
    blocks.push(
      ...sessionBlocks(
        `learning-${booking.id}`,
        sessionTitle("learning", booking),
        SLOT_COLORS.learning,
        { type: "learning", booking },
        booking.startsAt,
        booking.endsAt
      )
    )
  }

  return cropToNow(blocks, now)
}

export function cropToNow(blocks: CalendarBlock[], now: number) {
  const minute = Math.floor(now / MINUTE) * MINUTE
  return blocks.flatMap((block) => {
    if (block.end.getTime() <= minute) return []
    if (block.start.getTime() >= minute) return [block]
    return [{ ...block, start: new Date(minute), labelStart: block.start }]
  })
}

export function blockRange(block: Pick<CalendarBlock, "start" | "end" | "data">) {
  const source = block.data?.slot ?? block.data?.booking
  return source
    ? { start: new Date(source.startsAt), end: new Date(source.endsAt) }
    : { start: block.start, end: block.end }
}

export function nextReconcileDelay(
  slots: readonly MySlot[] | null,
  now: number,
  attempt: number
): number | null {
  if (isServerBehind(slots, now)) {
    return attempt < RECONCILE_BACKOFF_MS.length
      ? RECONCILE_BACKOFF_MS[attempt]!
      : null
  }
  let nextStart = Infinity
  for (const slot of slots ?? []) {
    if (!waitsForStart(slot)) continue
    const start = time(slot.startsAt)
    if (start > now) nextStart = Math.min(nextStart, start)
  }
  return Number.isFinite(nextStart) ? nextStart - now + RECONCILE_MARGIN_MS : null
}

function waitsForStart(slot: MySlot) {
  return slot.state === "AVAILABLE" || slot.state === "BOOKED"
}

export function isServerBehind(slots: readonly MySlot[] | null, now: number) {
  return (slots ?? []).some(
    (slot) =>
      waitsForStart(slot) &&
      time(slot.startsAt) <= now &&
      time(slot.endsAt) > now
  )
}

export function getLearningSessions(bookings: MyBookings | null, now: number) {
  return (bookings?.learning ?? []).filter(
    (booking) =>
      (booking.status === "REQUESTED" || booking.status === "CONFIRMED") &&
      time(booking.endsAt) > now
  )
}

export function durationMinutes(start: Date, end: Date) {
  return (end.getTime() - start.getTime()) / 60_000
}

export type ValidationContext = {
  otherSlots: readonly MySlot[]
  teaching: readonly Booking[]
  learning: readonly Booking[]
  formatRange?: (startsAt: string, endsAt: string) => string
}

const defaultFormatRange = (startsAt: string, endsAt: string) => {
  const format = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  })
  const end = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })
  return `${format.format(new Date(startsAt))}–${end.format(new Date(endsAt))}`
}

const overlaps = (
  start: Date,
  end: Date,
  item: { startsAt: string; endsAt: string }
) => start.getTime() < time(item.endsAt) && end.getTime() > time(item.startsAt)

export function slotValidationMessage(
  start: Date,
  end: Date,
  context: ValidationContext,
  now: number
): string | null {
  const formatRange = context.formatRange ?? defaultFormatRange
  const minutes = durationMinutes(start, end)
  if (!Number.isFinite(minutes)) return "Choose a start and an end time."
  if (minutes <= 0) return "The end has to be after the start."
  if (start.getTime() <= now) return "A slot has to start in the future."
  if (minutes < MIN_SLOT_MINUTES) {
    return `A slot has to last at least ${MIN_SLOT_MINUTES} minutes.`
  }
  if (minutes > MAX_SLOT_MINUTES) {
    return `A slot can last ${MAX_SLOT_MINUTES / 60} hours at most. Split longer times into several slots.`
  }

  const blocking = context.otherSlots.find(
    (slot) => time(slot.endsAt) > now && overlaps(start, end, slot)
  )
  if (blocking) {
    const range = formatRange(blocking.startsAt, blocking.endsAt)
    const booking = context.teaching.find(
      (item) => holdsSlot(item) && rangeKey(item) === rangeKey(blocking)
    )
    switch (effectiveState(blocking, booking, now)) {
      case "AVAILABLE":
        return `This overlaps your open time, ${range}.`
      case "UNUSED":
        return `This overlaps a slot that started without a session (${range}). Open it to reuse that time.`
      default:
        return `This overlaps a ${sessionTitle("teaching", booking).toLowerCase()}, ${range}.`
    }
  }

  const busy = context.learning.find((booking) => overlaps(start, end, booking))
  return busy
    ? `This overlaps a ${sessionTitle("learning", busy).toLowerCase()}, ${formatRange(busy.startsAt, busy.endsAt)}.`
    : null
}

const QUARTER_HOUR = 15 * 60_000

export function nextQuarterHour(now: number) {
  return new Date((Math.floor(now / QUARTER_HOUR) + 1) * QUARTER_HOUR)
}

export function suggestedRange(
  picked: { start: Date; end?: Date | null; allDay?: boolean },
  now: number
) {
  const start = new Date(picked.start)
  if (picked.allDay) start.setHours(9, 0, 0, 0)

  const end =
    picked.end && !picked.allDay
      ? new Date(picked.end)
      : new Date(start.getTime() + HOUR)

  if (start.getTime() <= now) {
    const length = end.getTime() - start.getTime()
    const nextStart = nextQuarterHour(now)
    return { start: nextStart, end: new Date(nextStart.getTime() + length) }
  }
  return { start, end }
}

export function reuseRange(slot: { endsAt: string }, now: number) {
  const start = nextQuarterHour(now)
  const slotEnd = time(slot.endsAt)
  const end =
    slotEnd - start.getTime() >= MIN_SLOT_MINUTES * MINUTE
      ? new Date(slotEnd)
      : new Date(start.getTime() + HOUR)
  return { start, end }
}

const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: "Your session ended. Sign in again to use your calendar.",
  SLOT_TIMES_REQUIRED: "Choose both a start and an end time.",
  SLOT_IN_PAST: "Availability must start in the future.",
  SLOT_LENGTH: "A slot must last between 15 minutes and 4 hours.",
  SLOT_OVERLAP: "This time overlaps another slot on your calendar.",
  SLOT_STARTED: "This session has started, so its slot can’t be changed.",
  SLOT_NOT_FOUND: "This slot is no longer on your calendar. It has been refreshed.",
  SLOT_BOOKED: "This slot has a booking. Cancel the booking first.",
  YOU_ARE_BUSY:
    "This time overlaps a session you’re attending as a learner.",
}

export function describeCalendarError(
  error: unknown,
  action: "load" | "add" | "change" | "delete"
) {
  if (error instanceof ApiError) {
    const verb = { load: "load", add: "add", change: "change", delete: "remove" }[
      action
    ]
    return {
      code: error.code,
      message:
        ERROR_MESSAGES[error.code] ??
        `Couldn’t ${verb} ${action === "load" ? "your calendar" : "this slot"}. Try again.`,
    }
  }

  return {
    code: "NETWORK_ERROR",
    message: "Couldn’t reach SkillSwap. Check your connection and try again.",
  }
}
