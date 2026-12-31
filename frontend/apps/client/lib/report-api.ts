import { apiRequest } from "./api-client"
import { getBookingHistory, type Booking } from "./session-api"

export const REPORT_MAX_LENGTH = 1000

export function sendReport(
  bookingId: string,
  text: string,
  accessToken?: string | null
) {
  return apiRequest<{ id: string }>(
    `/bookings/${encodeURIComponent(bookingId)}/reports`,
    { method: "POST", accessToken, json: { text } }
  )
}

export async function getSharedBookingIds(
  userId: string,
  accessToken?: string | null,
  signal?: AbortSignal
) {
  const getSide = async (kind: "learning" | "teaching") => {
    const shared: Booking[] = []
    for (let page = 0; ; page++) {
      const { bookings, hasMore } = await getBookingHistory(
        kind,
        page,
        accessToken,
        signal
      )
      shared.push(
        ...bookings.filter(
          (booking) =>
            (kind === "learning" ? booking.teacherId : booking.learnerId) ===
            userId
        )
      )
      if (!hasMore) return shared
    }
  }

  const sides = await Promise.all([getSide("learning"), getSide("teaching")])
  return sides
    .flat()
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    .map((booking) => booking.id)
}
