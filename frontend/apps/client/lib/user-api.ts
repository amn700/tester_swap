import { apiRequest, requireId } from "./api-client"

export const DISPLAY_NAME_MAX = 10

export interface CurrentUser {
  id: string
  username: string
  displayName: string
  email: string
  firstName: string | null
  lastName: string | null
  bio: string | null
  avatarUrl: string | null
  timezone: string | null
  role: "USER" | "ADMIN"
  emailVerified: boolean
  twoFactorEnabled: boolean
  lastSeen: string | null
  createdAt: string
}

export function getCurrentUser(accessToken: string, signal?: AbortSignal) {
  return apiRequest<CurrentUser>("/users/me", { accessToken, signal })
}

export interface ProfileUpdate {
  displayName: string
  firstName: string | null
  lastName: string | null
  bio: string | null
  avatarUrl: string | null
  timezone: string | null
}

export function updateProfile(update: ProfileUpdate, accessToken: string) {
  return apiRequest<CurrentUser>("/users/me", {
    accessToken,
    method: "PATCH",
    json: update,
  })
}

export function uploadAvatar(file: File, accessToken: string) {
  const formData = new FormData()
  formData.append("file", file)
  return apiRequest<CurrentUser>("/users/me/avatar", {
    accessToken,
    method: "POST",
    formData,
  })
}

export function removeAvatar(accessToken: string) {
  return apiRequest<CurrentUser>("/users/me/avatar", {
    accessToken,
    method: "DELETE",
  })
}

export interface PublicUser {
  id: string
  username: string
  displayName: string
  bio: string | null
  avatarUrl: string | null
  timezone: string | null
  createdAt: string
}

export async function getPublicUser(
  userId: string,
  accessToken: string,
  signal?: AbortSignal
) {
  requireId(userId, "USER_NOT_FOUND")
  return apiRequest<PublicUser>(`/users/${encodeURIComponent(userId)}`, {
    accessToken,
    signal,
  })
}
