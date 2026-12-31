"use client"

import dynamic from "next/dynamic"
import { useLabBooking } from "../../_components/lab-booking-context"
import { loadFontsLocally } from "../_lib/local-fonts"

const Whiteboard = dynamic(
  () => {
    loadFontsLocally()
    return import("./excalidraw-whiteboard").then((m) => m.ExcalidrawWhiteboard)
  },
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full min-h-120 w-full place-items-center rounded-xl border text-sm text-muted-foreground">
        Loading whiteboard…
      </div>
    ),
  }
)

export default function WhiteboardClient() {
  const booking = useLabBooking()
  return <Whiteboard key={booking.id} bookingId={booking.id} />
}
