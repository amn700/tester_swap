import type { Metadata } from "next"

import { BookingDetail } from "./_components/booking-detail"

export const metadata: Metadata = {
  title: "Session details",
}

export default async function BookingPage({
  params,
}: {
  params: Promise<{ bookingId: string }>
}) {
  const { bookingId } = await params
  return <BookingDetail key={bookingId} bookingId={bookingId} />
}
