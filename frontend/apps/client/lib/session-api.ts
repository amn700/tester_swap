import { apiRequest, requireId } from "./api-client"

export type BookingStatus =
  "REQUESTED" | "CONFIRMED" | "COMPLETED" | "CANCELLED"

export interface Booking {
  id: string
  status: BookingStatus
  lessonId: string
  lessonTitle: string
  category: string
  videoCall: boolean
  teacherId: string
  teacherName: string
  teacherAvatarUrl: string | null
  learnerId: string
  learnerName: string
  learnerAvatarUrl: string | null
  startsAt: string
  endsAt: string
  createdAt: string
  completedAt: string | null
  cancelledAt: string | null
}

interface BookingPage {
  content: Booking[]
  page: {
    size: number
    number: number
    totalElements: number
    totalPages: number
  }
}

export interface MyBookings {
  learning: Booking[]
  teaching: Booking[]
}

const BOOKING_PAGE_SIZE = 50

export function isLabBookingOpen(booking: Booking, now = Date.now()): boolean {
  const startsAt = Date.parse(booking.startsAt)
  return (
    booking.status === "CONFIRMED" &&
    Number.isFinite(startsAt) &&
    startsAt <= now
  )
}

export function bookLesson(
  lessonId: string,
  slotId: string,
  accessToken: string
): Promise<Booking> {
  return apiRequest<Booking>("/bookings", {
    method: "POST",
    accessToken,
    json: { lessonId, slotId },
  })
}

function getBookings(
  kind: "learning" | "teaching",
  accessToken: string | null | undefined,
  page: number,
  signal?: AbortSignal
) {
  const query = new URLSearchParams({
    page: String(page),
    size: String(BOOKING_PAGE_SIZE),
  })

  return apiRequest<BookingPage>(`/me/bookings/${kind}?${query}`, {
    accessToken,
    signal,
  })
}

async function getUpcomingBookings(
  kind: "learning" | "teaching",
  accessToken: string | null | undefined,
  signal?: AbortSignal
) {
  const now = Date.now()
  const firstPage = await getBookings(kind, accessToken, 0, signal)
  const bookings = [...firstPage.content]

  for (
    let pageNumber = 1;
    pageNumber < firstPage.page.totalPages;
    pageNumber++
  ) {
    const lastBooking = bookings.at(-1)
    if (lastBooking && new Date(lastBooking.startsAt).getTime() <= now) {
      break
    }

    const nextPage = await getBookings(kind, accessToken, pageNumber, signal)
    bookings.push(...nextPage.content)

    if (nextPage.content.length === 0) {
      break
    }
  }

  return bookings
}

export async function getMyBookings(
  accessToken?: string | null,
  signal?: AbortSignal
): Promise<MyBookings> {
  const [learning, teaching] = await Promise.all([
    getUpcomingBookings("learning", accessToken, signal),
    getUpcomingBookings("teaching", accessToken, signal),
  ])

  return {
    learning,
    teaching,
  }
}

export async function getBooking(
  bookingId: string,
  accessToken: string,
  signal?: AbortSignal
): Promise<Booking> {
  requireId(bookingId, "BOOKING_NOT_FOUND")
  return apiRequest<Booking>(`/bookings/${encodeURIComponent(bookingId)}`, {
    accessToken,
    signal,
  })
}

export interface CallToken {
  token: string
  url: string
  room: string
  videoCall: boolean
}

export function getCallToken(
  bookingId: string,
  accessToken: string,
  signal?: AbortSignal
): Promise<CallToken> {
  return apiRequest<CallToken>(
    `/bookings/${encodeURIComponent(bookingId)}/call-token`,
    { method: "POST", accessToken, signal }
  )
}

export async function confirmBooking(
  bookingId: string,
  accessToken?: string | null
): Promise<Booking> {
  return apiRequest<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}/confirm`,
    { method: "POST", accessToken }
  )
}

export async function cancelBooking(
  bookingId: string,
  accessToken?: string | null
): Promise<Booking> {
  return apiRequest<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
    { method: "POST", accessToken }
  )
}

export async function completeBooking(
  bookingId: string,
  accessToken?: string | null
): Promise<Booking> {
  return apiRequest<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}/complete`,
    { method: "POST", accessToken }
  )
}

export interface BookingHistoryPage {
  bookings: Booking[]
  hasMore: boolean
}

export async function getBookingHistory(
  kind: "learning" | "teaching",
  page: number,
  accessToken?: string | null,
  signal?: AbortSignal
): Promise<BookingHistoryPage> {
  const result = await getBookings(kind, accessToken, page, signal)
  return {
    bookings: result.content,
    hasMore: page + 1 < result.page.totalPages,
  }
}
