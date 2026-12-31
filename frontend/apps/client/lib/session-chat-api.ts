import "./zod-config"
import { z } from "zod"

import { apiRequest } from "./api-client"

const sessionChatMessageSchema = z.object({
  id: z.string(),
  bookingId: z.string(),
  senderId: z.string(),
  content: z.string(),
  createdAt: z
    .string()
    .refine((value) => Number.isFinite(Date.parse(value)), "Invalid date"),
  readAt: z.string().nullable(),
})

export type SessionChatMessage = z.infer<typeof sessionChatMessageSchema>

export type SessionChatPage = {
  content: SessionChatMessage[]
  page: {
    size: number
    number: number
    totalElements: number
    totalPages: number
  }
}

export const CHAT_PAGE_SIZE = 50

export function getSessionChatHistory(
  bookingId: string,
  accessToken: string,
  page = 0,
  signal?: AbortSignal
) {
  const query = new URLSearchParams({
    page: String(page),
    size: String(CHAT_PAGE_SIZE),
  })
  return apiRequest<SessionChatPage>(
    `/bookings/${encodeURIComponent(bookingId)}/messages?${query}`,
    { accessToken, signal }
  )
}

export function parseSessionChatMessage(
  value: unknown
): SessionChatMessage | null {
  return sessionChatMessageSchema.safeParse(value).data ?? null
}

export function mergeSessionChatMessages(
  current: readonly SessionChatMessage[],
  incoming: readonly SessionChatMessage[]
) {
  const messagesById = new Map(current.map((message) => [message.id, message]))
  for (const message of incoming) messagesById.set(message.id, message)
  return [...messagesById.values()].sort(
    (left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt)
  )
}
