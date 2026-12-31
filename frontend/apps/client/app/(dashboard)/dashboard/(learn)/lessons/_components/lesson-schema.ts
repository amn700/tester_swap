import "@/lib/zod-config"
import { z } from "zod"

import { LESSON_CATEGORIES } from "@/lib/lesson-categories"

export { LESSON_CATEGORIES } from "@/lib/lesson-categories"

export const TITLE_MAX = 60
export const DESCRIPTION_MAX = 160

export const lessonSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Give your lesson a title of at least 3 characters.")
    .max(TITLE_MAX, `Keep the title to ${TITLE_MAX} characters.`),
  category: z.enum(LESSON_CATEGORIES, {
    error: "Pick a category.",
  }),
  description: z
    .string()
    .trim()
    .min(20, "Describe the lesson in at least 20 characters.")
    .max(DESCRIPTION_MAX, `Keep it under ${DESCRIPTION_MAX} characters.`),
  videoCall: z.boolean(),
})

export const localDraftSchema = z.object({
  title: z.string(),
  category: z.enum(LESSON_CATEGORIES).optional(),
  description: z.string(),
  videoCall: z.boolean(),
})

export type LessonFormInput = z.input<typeof lessonSchema>
export type LessonFormValues = z.output<typeof lessonSchema>

export const LESSON_STEPS = [
  { title: "Basics", fields: ["title", "category", "description"] },
  { title: "Session", fields: ["videoCall"] },
  { title: "Review", fields: [] },
] as const satisfies readonly {
  title: string
  fields: readonly (keyof LessonFormInput)[]
}[]

export const REVIEW_STEP = LESSON_STEPS.length
