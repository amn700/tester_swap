import { apiRequest, apiRequestNoContent } from "./api-client"

export interface Friend {
  userId: string
  username: string
  displayName: string
  avatarUrl: string | null
  online: boolean
}

export interface FriendRequest {
  requestId: string
  userId: string
  username: string
  displayName: string
  avatarUrl: string | null
  createdAt: string
}

export function getFriends(accessToken: string): Promise<Friend[]> {
  return apiRequest<Friend[]>("/friends", { accessToken })
}

export function getIncomingRequests(
  accessToken: string
): Promise<FriendRequest[]> {
  return apiRequest<FriendRequest[]>("/friends/requests/incoming", {
    accessToken,
  })
}

export function getOutgoingRequests(
  accessToken: string
): Promise<FriendRequest[]> {
  return apiRequest<FriendRequest[]>("/friends/requests/outgoing", {
    accessToken,
  })
}

export function sendFriendRequest(
  userId: string,
  accessToken: string
): Promise<FriendRequest> {
  return apiRequest<FriendRequest>("/friends/requests", {
    method: "POST",
    accessToken,
    json: { userId },
  })
}

export function acceptFriendRequest(
  requestId: string,
  accessToken: string
): Promise<void> {
  return apiRequestNoContent(
    `/friends/requests/${encodeURIComponent(requestId)}/accept`,
    { method: "POST", accessToken }
  )
}

export function deleteFriendRequest(
  requestId: string,
  accessToken: string
): Promise<void> {
  return apiRequestNoContent(
    `/friends/requests/${encodeURIComponent(requestId)}`,
    { method: "DELETE", accessToken }
  )
}

export function removeFriend(
  userId: string,
  accessToken: string
): Promise<void> {
  return apiRequestNoContent(`/friends/${encodeURIComponent(userId)}`, {
    method: "DELETE",
    accessToken,
  })
}
