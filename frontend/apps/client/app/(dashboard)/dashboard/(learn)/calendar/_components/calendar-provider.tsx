"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { useRouter } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { EventCalendar } from "@workspace/ui/components/reui/event-calendar/event-calendar"
import { getDayKey } from "@workspace/ui/components/reui/event-calendar/event-calendar-lib"
import { toast } from "@workspace/ui/components/sonner"
import type {
  CalendarView,
  EventCalendarProposedUpdate,
  EventCalendarSlotDraft,
  EventCalendarSlotInfo,
} from "@workspace/ui/components/reui/event-calendar/event-calendar-types"
import { useAuth } from "@/components/auth-provider"
import { MAX_SLOT_MINUTES, type MySlot } from "@/lib/calendar-api"
import { isLocalChange } from "@/lib/local-changes"
import { getMyBookings, type Booking, type MyBookings } from "@/lib/session-api"
import { cn } from "@/lib/utils"

import { useAvailability } from "../../../../_shared/components/availability-provider"
import {
  CancelSessionDialog,
  canCancelBooking,
} from "../../../../_shared/components/cancel-session-dialog"
import { useNotificationEvent } from "../../../../_shared/components/notifications-provider"
import {
  blockRange,
  buildCalendar,
  describeCalendarError,
  durationMinutes,
  effectiveState,
  getLearningSessions,
  isServerBehind,
  nextReconcileDelay,
  rangeKey,
  reuseRange,
  slotValidationMessage,
  suggestedRange,
  type CalendarBlock,
  type CalendarSlotData,
} from "../_lib/calendar-model"
import {
  isPastDay,
  isPastStart,
  PAST_DAY_CLASS,
  PastHoursOverlay,
} from "./past-time"

const FULL_WIDTH_SLOTS =
  "[--ec-event-gutter:0px] [--ec-event-inset:0px] [--ec-event-min-h:1rem]"

const DROP_HINT = {
  labels: {
    dropNotAllowed: "This slot can’t go here.",
  },
}

const HOUR = 60 * 60 * 1000
const CLOCK_TICK_MS = 30_000

function toDateTimeInput(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}

const subscribeToNothing = () => () => {}
const readTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
const noTimeZoneOnServer = () => null

export default function CalendarProvider({
  children,
  className,
  defaultView = "week",
}: {
  children: React.ReactNode
  className?: string
  defaultView?: CalendarView
}) {
  const { accessToken } = useAuth()
  const router = useRouter()
  const timeZone = useSyncExternalStore(
    subscribeToNothing,
    readTimeZone,
    noTimeZoneOnServer
  )
  const {
    slots,
    error: slotsError,
    reload: reloadSlots,
    addSlot,
    changeSlot,
    moveSlot,
    removeSlot,
  } = useAvailability()
  const [bookings, setBookings] = useState<MyBookings | null>(null)
  const [bookingsError, setBookingsError] = useState<unknown>(null)
  const latestBookingsLoad = useRef(0)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isMoving, setIsMoving] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarBlock | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [start, setStart] = useState("")
  const [end, setEnd] = useState("")
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null)
  const [isCancelOpen, setIsCancelOpen] = useState(false)

  const reloadBookings = useCallback(async () => {
    if (!accessToken) return
    const load = ++latestBookingsLoad.current
    try {
      const next = await getMyBookings(accessToken)
      if (load !== latestBookingsLoad.current) return
      setBookings(next)
      setBookingsError(null)
    } catch (error) {
      if (load === latestBookingsLoad.current) setBookingsError(error)
    }
  }, [accessToken])

  const reloadAll = useCallback(
    () => Promise.all([reloadBookings(), reloadSlots()]).then(() => undefined),
    [reloadBookings, reloadSlots]
  )

  useEffect(() => {
    void reloadBookings()
  }, [reloadBookings])

  useNotificationEvent(
    ({ parsed, own }) =>
      (parsed.kind === "booking" && parsed.type !== "BOOKING_REVIEWED") ||
      (parsed.kind === "lesson" && parsed.type === "LESSON_PAUSED" && !own),
    () => void reloadAll()
  )
  useNotificationEvent(
    ({ parsed }) =>
      parsed.kind === "slot" &&
      !isLocalChange(parsed.slotId) &&
      !(parsed.previous && isLocalChange(parsed.previous.slotId)),
    () => void reloadSlots()
  )

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void reloadAll()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [reloadAll])

  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), CLOCK_TICK_MS)
    return () => window.clearInterval(timer)
  }, [])

  const reconcileAttempt = useRef(0)
  useEffect(() => {
    const at = Date.now()
    if (!isServerBehind(slots, at)) reconcileAttempt.current = 0
    const delay = nextReconcileDelay(slots, at, reconcileAttempt.current)
    if (delay === null || delay > HOUR) return
    const timer = window.setTimeout(() => {
      if (isServerBehind(slots, Date.now())) reconcileAttempt.current++
      setNow(Date.now())
      void reloadAll()
    }, delay)
    return () => window.clearTimeout(timer)
  }, [slots, now, reloadAll])

  const failure = slotsError ?? bookingsError
  const loadError = failure ? describeCalendarError(failure, "load") : null
  const isLoading = !loadError && (!slots || !bookings || !timeZone)

  const events = useMemo(
    () =>
      buildCalendar(
        slots ?? [],
        bookings ?? { teaching: [], learning: [] },
        now
      ),
    [slots, bookings, now]
  )
  const formatRange = useCallback(
    (startsAt: string, endsAt: string) => {
      const zone = timeZone ?? undefined
      const day = new Intl.DateTimeFormat(undefined, {
        timeZone: zone,
        weekday: "short",
        hour: "numeric",
        minute: "2-digit",
      })
      const until = new Intl.DateTimeFormat(undefined, {
        timeZone: zone,
        hour: "numeric",
        minute: "2-digit",
      })
      return `${day.format(new Date(startsAt))}–${until.format(new Date(endsAt))}`
    },
    [timeZone]
  )
  const validationContext = (ownId: string | undefined) => ({
    otherSlots: (slots ?? []).filter((slot) => slot.id !== ownId),
    teaching: bookings?.teaching ?? [],
    learning: learningSessions,
    formatRange,
  })
  const learningSessions = useMemo(
    () => getLearningSessions(bookings, now),
    [bookings, now]
  )

  const clickedSlot = editingEvent?.data?.slot
  const editingSlot = clickedSlot
    ? (slots?.find((slot) => slot.id === clickedSlot.id) ??
      slots?.find(
        (slot) =>
          rangeKey(slot) === rangeKey(clickedSlot) &&
          (slot.state === "AVAILABLE" || slot.state === "UNUSED")
      ))
    : undefined
  const isUnused =
    editingEvent?.data?.type === "unused" ||
    (!!editingSlot && effectiveState(editingSlot, undefined, now) === "UNUSED")
  const isEditing = editorOpen && !isSaving
  const validationMessage = isEditing
    ? slotValidationMessage(
        new Date(start),
        new Date(end),
        validationContext(editingSlot?.id),
        now
      )
    : null
  const isUnchanged =
    !isUnused &&
    !!editingSlot &&
    !!editingEvent &&
    start === toDateTimeInput(blockRange(editingEvent).start) &&
    end === toDateTimeInput(blockRange(editingEvent).end)

  const retry = () => void reloadAll()

  const openEditor = useCallback(
    (
      event: CalendarBlock | null,
      picked?: EventCalendarSlotInfo | EventCalendarSlotDraft
    ) => {
      const range = picked
        ? suggestedRange(
            {
              start: new Date("date" in picked ? picked.date : picked.start),
              end: picked.end,
              allDay: picked.allDay,
            },
            Date.now()
          )
        : suggestedRange({ start: new Date(Date.now() + HOUR) }, Date.now())
      const slot = event?.data?.slot
      const shown =
        event?.data?.type === "unused" && slot
          ? reuseRange(slot, Date.now())
          : event
            ? blockRange(event)
            : range
      setEditingEvent(event)
      setStart(toDateTimeInput(shown.start))
      setEnd(toDateTimeInput(shown.end))
      setActionError(null)
      setEditorOpen(true)
    },
    []
  )

  const closeEditor = () => {
    setEditorOpen(false)
    setEditingEvent(null)
  }

  const submit = async (
    action: "add" | "change" | "delete",
    request: () => Promise<unknown>
  ) => {
    setIsSaving(true)
    setActionError(null)
    try {
      await request()
      closeEditor()
    } catch (error) {
      setActionError(describeCalendarError(error, action).message)
    } finally {
      setIsSaving(false)
    }
  }

  const saveAvailability = () => {
    if (validationMessage) return

    const startsAt = new Date(start).toISOString()
    const endsAt = new Date(end).toISOString()
    return editingSlot
      ? submit("change", () => changeSlot(editingSlot, startsAt, endsAt))
      : submit("add", () => addSlot(startsAt, endsAt))
  }

  const deleteAvailability = () => {
    if (editingSlot) {
      return submit("delete", () => removeSlot(editingSlot))
    }
  }

  const dropProblem = ({
    event,
    start,
    end,
  }: EventCalendarProposedUpdate<CalendarSlotData>) =>
    slotValidationMessage(
      start,
      end,
      validationContext(event.data?.slot?.id),
      Date.now()
    )
  const canDrop = (update: EventCalendarProposedUpdate<CalendarSlotData>) =>
    dropProblem(update) === null

  const dropAvailability = async (slot: MySlot, start: Date, end: Date) => {
    setIsMoving(true)
    try {
      await moveSlot(slot, start.toISOString(), end.toISOString())
    } catch (error) {
      toast.error(describeCalendarError(error, "change").message)
    } finally {
      setIsMoving(false)
    }
  }

  if (!timeZone) {
    return (
      <Card className={className}>
        <CardContent>
          <p role="status">Loading your calendar…</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <EventCalendar<CalendarSlotData>
      className={cn("flex h-full min-h-0 flex-1 flex-col gap-3", className)}
      events={events}
      interactions={{ drag: !isMoving, resize: !isMoving }}
      i18n={DROP_HINT}
      canDropEvent={canDrop}
      getDropHint={dropProblem}
      onEventUpdate={(update) => {
        const slot = update.event.data?.slot
        if (!slot || !canDrop(update)) return false
        void dropAvailability(slot, update.start, update.end)
      }}
      onEventClick={(occurrence, event) => {
        const booking = occurrence.event.data?.booking
        if (booking && canCancelBooking(booking)) {
          event.preventDefault()
          setCancelTarget(booking)
          setIsCancelOpen(true)
          return
        }
        if (booking) {
          event.preventDefault()
          router.push(`/dashboard/sessions/${encodeURIComponent(booking.id)}`)
          return
        }
        const type = occurrence.event.data?.type
        if (
          (type !== "availability" && type !== "unused") ||
          !occurrence.event.data?.slot ||
          isMoving
        ) {
          return
        }
        event.preventDefault()
        openEditor(occurrence.event)
      }}
      dayClassName={(day) =>
        isPastDay(day, timeZone) ? PAST_DAY_CLASS : undefined
      }
      renderDayColumnBackground={({ day, boundsStartMin, boundsEndMin }) => (
        <PastHoursOverlay
          day={day}
          timeZone={timeZone}
          boundsStartMin={boundsStartMin}
          boundsEndMin={boundsEndMin}
        />
      )}
      canSelectSlot={(slot) =>
        slot.allDay
          ? !isPastDay(slot.start, timeZone) &&
            getDayKey(slot.start, timeZone) ===
              getDayKey(new Date(slot.end.getTime() - 1), timeZone)
          : !isPastStart(slot.start) &&
            durationMinutes(slot.start, slot.end) <= MAX_SLOT_MINUTES
      }
      onSlotClick={(slot) => {
        const isPast = slot.allDay
          ? isPastDay(slot.date, timeZone)
          : isPastStart(slot.date)
        if (!isPast) openEditor(null, slot)
      }}
      onSelectSlot={(slot) => openEditor(null, slot)}
      defaultDate={new Date()}
      defaultView={defaultView}
      timeZone={timeZone}
      views={["month", "week", "day", "agenda"]}
      defaultViewSettings={{ nowIndicator: true, weekends: true }}
      dayStartHour={0}
      dayEndHour={24}
      classNames={{
        dayColumn: FULL_WIDTH_SLOTS,
        timedChip:
          "items-center justify-center text-center [&.flex-col]:justify-start",
        navButton: "rounded-(--client-control-radius)",
      }}
      slotDuration={30}
      snapDuration={15}
      weekStartsOn={1}
      navButtonVariant="outline"
      navButtonSize="default"
      // The custom ones move with JavaScript on every scroll, which Firefox reports.
      scrollbars="native"
    >
      {children}
      {isLoading && (
        <Card>
          <CardContent>
            <p role="status">Loading your calendar…</p>
          </CardContent>
        </Card>
      )}
      {loadError && (
        <Card role="alert">
          <CardContent className="flex flex-col gap-3">
            <p>{loadError.message}</p>
            <Button
              type="button"
              variant="outline"
              className="w-fit"
              onClick={retry}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      )}
      {!isLoading && !loadError && events.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No upcoming availability or sessions yet. Select a time on the
          calendar to add availability.
        </p>
      )}
      <CancelSessionDialog
        booking={cancelTarget}
        open={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        onCancelled={(updated) => {
          setBookings((current) =>
            current
              ? {
                  learning: current.learning.map((item) =>
                    item.id === updated.id ? updated : item
                  ),
                  teaching: current.teaching.map((item) =>
                    item.id === updated.id ? updated : item
                  ),
                }
              : current
          )
          void reloadSlots()
        }}
        onStale={retry}
      />
      <Dialog
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open && !isSaving) closeEditor()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isUnused
                ? "Slot not used"
                : editingSlot
                  ? "Edit availability"
                  : "Add availability"}
            </DialogTitle>
            <DialogDescription>
              {isUnused
                ? "This slot started without a session, so nobody can book it. Remove it, or use the time it still holds for a new slot. A request nobody confirmed is expired and the learner is told."
                : "Set a future time learners can book. Slots must be 15 minutes to 4 hours long."}
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="availability-start">Starts</FieldLabel>
              <Input
                id="availability-start"
                type="datetime-local"
                min={toDateTimeInput(new Date())}
                value={start}
                required
                disabled={isSaving}
                aria-invalid={!!validationMessage}
                aria-describedby="availability-validation"
                onChange={(event) => setStart(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="availability-end">Ends</FieldLabel>
              <Input
                id="availability-end"
                type="datetime-local"
                min={start || undefined}
                value={end}
                required
                disabled={isSaving}
                aria-invalid={!!validationMessage}
                aria-describedby="availability-validation"
                onChange={(event) => setEnd(event.target.value)}
              />
            </Field>
          </FieldGroup>
          {actionError && (
            <p role="alert" className="text-sm text-destructive">
              {actionError}
            </p>
          )}
          {validationMessage && !isSaving && (
            <p
              id="availability-validation"
              role="alert"
              className="text-sm text-destructive"
            >
              {validationMessage}
            </p>
          )}
          <DialogFooter className="sm:justify-between">
            {editingSlot && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => void deleteAvailability()}
                disabled={isSaving}
              >
                {isUnused ? "Remove slot" : "Remove availability"}
              </Button>
            )}
            <div className="ml-auto flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={closeEditor}
                disabled={isSaving}
              >
                Close
              </Button>
              <Button
                type="button"
                onClick={() => void saveAvailability()}
                disabled={isSaving || !!validationMessage || isUnchanged}
              >
                {isSaving
                  ? "Saving…"
                  : isUnused
                    ? "Create new slot"
                    : editingSlot
                      ? "Save changes"
                      : "Add availability"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </EventCalendar>
  )
}
