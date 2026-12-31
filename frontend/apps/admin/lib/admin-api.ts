import { apiRequest, apiRequestNoContent, requireId } from "./api-client"

export type Page<T> = {
  content: T[]
  page: { size: number; number: number; totalElements: number; totalPages: number }
}

export type Role = "USER" | "MODERATOR" | "ADMIN"
export type AccountStatus = "ACTIVE" | "SUSPENDED"

export type MemberRow = {
  id: string
  username: string
  displayName: string
  email: string
  avatarUrl: string
  role: Role
  status: AccountStatus
  createdAt: string
  lastSeen: string | null
}

export type Member = MemberRow & {
  firstName: string | null
  lastName: string | null
  bio: string | null
  timezone: string | null
  suspendedAt: string | null
  emailVerified: boolean
  twoFactorEnabled: boolean
}

export type MemberEdit = Pick<
  Member,
  "displayName" | "firstName" | "lastName" | "bio" | "timezone" | "avatarUrl"
>

export type MemberFilters = {
  q?: string
  role?: Role | ""
  status?: AccountStatus | ""
  page?: number
  size?: number
}

export type UserStats = {
  total: number
  active: number
  suspended: number
  createdInWindow: number
  windowDays: number
  registrationsPerDay: { day: string; count: number }[]
  generatedAt: string
}

export type SessionStats = {
  total: number
  requested: number
  confirmed: number
  completed: number
  cancelled: number
  liveNow: number
  upcoming: number
  windowDays: number
  perDay: { day: string; booked: number; completed: number; cancelled: number }[]
  generatedAt: string
}

export type CategoryStats = {
  category: string
  activeLessons: number
  teachers: number
  bookings: number
}

export type Report = {
  id: string
  text: string
  reporterId: string
  reporterName: string
  reporterAvatarUrl: string
  reportedId: string
  reportedName: string
  reportedAvatarUrl: string
  bookingId: string
  lessonTitle: string
  sessionStartsAt: string
  createdAt: string
}

type Token = string | null

const id = (value: string) => encodeURIComponent(value)

export function listMembers(filters: MemberFilters, accessToken: Token, signal?: AbortSignal) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") query.set(key, String(value))
  }
  return apiRequest<Page<MemberRow>>(`/admin/users?${query}`, { accessToken, signal })
}

export async function getMember(memberId: string, accessToken: Token, signal?: AbortSignal) {
  requireId(memberId, "USER_NOT_FOUND")
  return apiRequest<Member>(`/admin/users/${id(memberId)}`, { accessToken, signal })
}

export function editMember(memberId: string, edit: MemberEdit, accessToken: Token) {
  return apiRequest<Member>(`/admin/users/${id(memberId)}`, {
    method: "PATCH",
    accessToken,
    json: edit,
  })
}

export function changeRole(memberId: string, role: "USER" | "MODERATOR", accessToken: Token) {
  return apiRequest<Member>(`/admin/users/${id(memberId)}/role`, {
    method: "PATCH",
    accessToken,
    json: { role },
  })
}

export function setSuspended(memberId: string, suspended: boolean, accessToken: Token) {
  return apiRequest<Member>(
    `/admin/users/${id(memberId)}/${suspended ? "suspend" : "reactivate"}`,
    { method: "POST", accessToken }
  )
}

export function deleteMember(memberId: string, accessToken: Token) {
  return apiRequestNoContent(`/admin/users/${id(memberId)}`, {
    method: "DELETE",
    accessToken,
  })
}

export function getUserStats(days: number, accessToken: Token, signal?: AbortSignal) {
  return apiRequest<UserStats>(`/admin/stats/users?days=${days}`, { accessToken, signal })
}

export function getSessionStats(days: number, accessToken: Token, signal?: AbortSignal) {
  return apiRequest<SessionStats>(`/admin/stats/sessions?days=${days}`, { accessToken, signal })
}

export function getCategoryStats(accessToken: Token, signal?: AbortSignal) {
  return apiRequest<CategoryStats[]>("/admin/stats/categories", { accessToken, signal })
}

export function listReports(page: number, size: number, accessToken: Token, signal?: AbortSignal) {
  return apiRequest<Page<Report>>(`/admin/reports?page=${page}&size=${size}`, {
    accessToken,
    signal,
  })
}
