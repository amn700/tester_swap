import { apiRequest } from "./api-client"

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

export function getReportedBookingIds(accessToken: string) {
  return apiRequest<string[]>("/me/reported-bookings", { accessToken })
}
