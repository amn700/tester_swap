import { apiRequest } from "./api-client"
import type { LessonCategory } from "./lesson-categories"

export type DiscoverSort = "NEWEST" | "SOONEST" | "TOP_RATED"

export interface DiscoverLesson {
  lessonId: string
  title: string
  description: string
  category: LessonCategory
  videoCall: boolean
  teacherId: string
  teacherName: string
  teacherAvatarUrl: string | null
  nextSlotId: string | null
  nextSlotStartsAt: string | null
  nextSlotEndsAt: string | null
  rating: number | null
  ratingCount: number
}

export interface Page<T> {
  content: T[]
  page: {
    size: number
    number: number
    totalElements: number
    totalPages: number
  }
}

export interface DiscoverFilters {
  q: string
  category: string
  videoCall: string
  availableOnly: boolean
  sort: DiscoverSort
  page: number
}

const DISCOVER_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 50
const MAX_TEACHER_PAGES = 5

export function searchLessons(
  filters: DiscoverFilters,
  size = DISCOVER_PAGE_SIZE
): Promise<Page<DiscoverLesson>> {
  const query = new URLSearchParams({
    page: String(filters.page),
    size: String(size),
    sort: filters.sort,
  })

  if (filters.q.trim()) {
    query.set("q", filters.q.trim())
  }
  if (filters.category) {
    query.set("category", filters.category)
  }
  if (filters.videoCall) {
    query.set("videoCall", filters.videoCall)
  }
  if (filters.availableOnly) {
    query.set("availableOnly", "true")
  }

  return apiRequest<Page<DiscoverLesson>>(`/lessons?${query}`)
}

export function formatTeacherRating(rating: number | null, count: number) {
  return rating === null
    ? "New teacher"
    : `${rating.toFixed(1)} out of 5, ${count} ${count === 1 ? "review" : "reviews"}`
}

export interface Teacher {
  id: string
  name: string
  avatarUrl: string | null
  rating: number | null
  ratingCount: number
  lessons: DiscoverLesson[]
}

export interface TeacherResults {
  teachers: Teacher[]
  complete: boolean
}

export async function searchTeachers(
  filters: Pick<DiscoverFilters, "q" | "category">
): Promise<TeacherResults> {
  const getPage = (page: number) =>
    searchLessons(
      { ...filters, videoCall: "", availableOnly: false, sort: "NEWEST", page },
      MAX_PAGE_SIZE
    )

  const first = await getPage(0)
  const pageCount = Math.min(first.page.totalPages, MAX_TEACHER_PAGES)
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
      getPage(index + 1)
    )
  )

  const teachers = new Map<string, Teacher>()
  const seenLessons = new Set<string>()
  for (const lesson of [first, ...rest].flatMap((page) => page.content)) {
    if (seenLessons.has(lesson.lessonId)) continue
    seenLessons.add(lesson.lessonId)

    const teacher = teachers.get(lesson.teacherId)
    if (teacher) {
      teacher.lessons.push(lesson)
    } else {
      teachers.set(lesson.teacherId, {
        id: lesson.teacherId,
        name: lesson.teacherName,
        avatarUrl: lesson.teacherAvatarUrl,
        rating: lesson.rating,
        ratingCount: lesson.ratingCount,
        lessons: [lesson],
      })
    }
  }

  return {
    teachers: [...teachers.values()],
    complete: first.page.totalPages <= MAX_TEACHER_PAGES,
  }
}
