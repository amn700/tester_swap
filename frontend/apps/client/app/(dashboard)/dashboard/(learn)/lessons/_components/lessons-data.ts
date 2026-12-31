export const LESSON_FILTERS = ["All", "Active", "Drafts", "Paused"] as const

export type LessonFilter = (typeof LESSON_FILTERS)[number]
