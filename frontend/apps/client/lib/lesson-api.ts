import { apiRequest, apiRequestNoContent, requireId } from "./api-client"
import type { LessonCategory } from "./lesson-categories"

export type LessonStatus = "DRAFT" | "ACTIVE" | "PAUSED"

export interface Lesson {
  id: string
  teacherId: string
  teacherName: string
  teacherAvatarUrl: string | null
  title: string
  category: string
  description: string
  videoCall: boolean
  status: LessonStatus
  createdAt: string
  updatedAt: string
}

export interface LessonWriteBody {
  title: string
  category: LessonCategory
  description: string
  videoCall: boolean
}

export function createLesson(
  body: LessonWriteBody,
  accessToken?: string | null
): Promise<Lesson> {
  return apiRequest<Lesson>("/lessons", {
    method: "POST",
    accessToken,
    json: body,
  })
}

export function updateLesson(
  lessonId: string,
  body: LessonWriteBody,
  accessToken?: string | null
): Promise<Lesson> {
  return apiRequest<Lesson>(`/lessons/${encodeURIComponent(lessonId)}`, {
    method: "PUT",
    accessToken,
    json: body,
  })
}

export async function getLesson(
  lessonId: string,
  accessToken?: string | null
): Promise<Lesson> {
  requireId(lessonId, "LESSON_NOT_FOUND")
  return apiRequest<Lesson>(`/lessons/${encodeURIComponent(lessonId)}`, {
    accessToken,
  })
}

export function getMyLessons(
  accessToken?: string | null,
  signal?: AbortSignal
): Promise<Lesson[]> {
  return apiRequest<Lesson[]>("/me/lessons", { accessToken, signal })
}

export function publishLesson(
  lessonId: string,
  accessToken?: string | null
): Promise<Lesson> {
  return apiRequest<Lesson>(
    `/lessons/${encodeURIComponent(lessonId)}/publish`,
    { method: "POST", accessToken }
  )
}

export function pauseLesson(
  lessonId: string,
  accessToken?: string | null
): Promise<Lesson> {
  return apiRequest<Lesson>(`/lessons/${encodeURIComponent(lessonId)}/pause`, {
    method: "POST",
    accessToken,
  })
}

export function deleteLesson(
  lessonId: string,
  accessToken?: string | null
): Promise<void> {
  return apiRequestNoContent(`/lessons/${encodeURIComponent(lessonId)}`, {
    method: "DELETE",
    accessToken,
  })
}
