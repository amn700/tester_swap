import { apiRequest, apiRequestNoContent } from "./api-client"
import type { Page } from "./discover-api"

export const MAX_MESSAGE_LENGTH = 2000

export interface DirectMessage {
  id: string
  senderId: string
  recipientId: string
  content: string
  createdAt: string
}

export function getDirectMessages(
  friendId: string,
  page: number,
  size: number,
  accessToken: string
): Promise<Page<DirectMessage>> {
  const query = new URLSearchParams({ page: String(page), size: String(size) })
  return apiRequest<Page<DirectMessage>>(
    `/friends/${encodeURIComponent(friendId)}/messages?${query}`,
    { accessToken }
  )
}

export interface UnreadCount {
  userId: string
  count: number
}

export function getUnreadCounts(accessToken: string): Promise<UnreadCount[]> {
  return apiRequest<UnreadCount[]>("/friends/unread", { accessToken })
}

export function markConversationRead(
  friendId: string,
  accessToken: string
): Promise<void> {
  return apiRequestNoContent(
    `/friends/${encodeURIComponent(friendId)}/messages/read`,
    { method: "POST", accessToken }
  )
}
