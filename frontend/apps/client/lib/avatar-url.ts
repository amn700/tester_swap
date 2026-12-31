import { API_ORIGIN } from "./api-config"

export const BACKEND_DEFAULT_AVATAR = "/api/avatars/default.svg"

export function resolveAvatarUrl(
  avatarUrl: string | null | undefined,
  origin: string = API_ORIGIN
): string | null {
  if (!avatarUrl) return null
  if (avatarUrl === BACKEND_DEFAULT_AVATAR) return null
  if (/^(https?:|data:|blob:)/i.test(avatarUrl)) return avatarUrl
  if (avatarUrl.startsWith("/")) return `${origin}${avatarUrl}`
  return avatarUrl
}
