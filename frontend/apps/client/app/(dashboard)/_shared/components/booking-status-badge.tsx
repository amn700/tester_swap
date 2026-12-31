import {
  StatusBadge,
  type StatusTone,
} from "@workspace/ui/components/status-badge"

import type { Booking } from "@/lib/session-api"
import { cn } from "@/lib/utils"

import { getStatusLabel, isExpired } from "./booking-actions"

const STATUS_TONES: Record<Booking["status"], StatusTone> = {
  REQUESTED: "waiting",
  CONFIRMED: "active",
  COMPLETED: "done",
  CANCELLED: "off",
}

export function BookingStatusBadge({
  booking,
  className,
}: {
  booking: Booking
  className?: string
}) {
  return (
    <StatusBadge
      tone={STATUS_TONES[booking.status]}
      className={cn(isExpired(booking) && "italic", className)}
    >
      {getStatusLabel(booking)}
    </StatusBadge>
  )
}
