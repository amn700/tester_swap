export const LESSON_CATEGORIES = [
  "PROGRAMMING",
  "DATA",
  "DESIGN",
  "ART",
  "PHOTO_VIDEO",
  "MUSIC",
  "LANGUAGES",
  "WRITING",
  "ACADEMICS",
  "BUSINESS",
  "MARKETING",
  "FINANCE",
  "CAREER",
  "FITNESS",
  "WELLBEING",
  "COOKING",
  "CRAFTS",
  "GAMES",
] as const

export type LessonCategory = (typeof LESSON_CATEGORIES)[number]

export function formatCategory(category: string) {
  return category
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}
