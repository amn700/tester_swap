import { apiRequest, requireId } from "./api-client"

export interface UserReview {
  id: string
  bookingId: string
  reviewerId: string
  reviewerName: string
  reviewerAvatarUrl: string | null
  revieweeId: string
  stars: number
  comment: string | null
  createdAt: string
}

export interface UserReviewsPage {
  content: UserReview[]
  page: {
    size: number
    number: number
    totalElements: number
    totalPages: number
  }
}

export interface UserRating {
  userId: string
  average: number | null
  count: number
}

const REVIEW_PAGE_SIZE = 20

export function getUserReviews(
  userId: string,
  page = 0
): Promise<UserReviewsPage> {
  const query = new URLSearchParams({
    page: String(page),
    size: String(REVIEW_PAGE_SIZE),
  })

  return apiRequest<UserReviewsPage>(
    `/users/${encodeURIComponent(userId)}/reviews?${query}`
  )
}

export function getUserRating(userId: string): Promise<UserRating> {
  return apiRequest<UserRating>(`/users/${encodeURIComponent(userId)}/rating`)
}

export interface ReviewWriteBody {
  stars: number
  comment?: string
}

export async function getBookingReviews(
  bookingId: string,
  accessToken: string,
  signal?: AbortSignal
): Promise<UserReview[]> {
  requireId(bookingId, "BOOKING_NOT_FOUND")
  return apiRequest<UserReview[]>(
    `/bookings/${encodeURIComponent(bookingId)}/reviews`,
    { accessToken, signal }
  )
}

export function createReview(
  bookingId: string,
  body: ReviewWriteBody,
  accessToken: string
): Promise<UserReview> {
  return apiRequest<UserReview>(
    `/bookings/${encodeURIComponent(bookingId)}/reviews`,
    { method: "POST", accessToken, json: body }
  )
}
