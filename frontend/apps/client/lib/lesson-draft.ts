const DRAFT_PREFIX = "skillswap.lesson-draft."

export const draftKey = (owner: string) => `${DRAFT_PREFIX}${owner}`

export function clearLessonDrafts() {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(DRAFT_PREFIX)) window.localStorage.removeItem(key)
    }
  } catch {}
}
