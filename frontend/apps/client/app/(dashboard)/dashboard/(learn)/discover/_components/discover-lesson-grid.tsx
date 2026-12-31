"use client"

import { useAuth } from "@/components/auth-provider"
import type { DiscoverLesson } from "@/lib/discover-api"

import { LessonCard } from "./lesson-card"

export function DiscoverLessonGrid({
  lessons,
  total,
}: {
  lessons: DiscoverLesson[]
  total: number
}) {
  const { currentUser } = useAuth()
  const shown = currentUser
    ? lessons.filter((lesson) => lesson.teacherId !== currentUser.id)
    : lessons
  const count = total - (lessons.length - shown.length)

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold">Lessons</h2>
        <p className="text-sm text-muted-foreground">
          {count} {count === 1 ? "lesson" : "lessons"}
        </p>
      </div>
      {shown.length > 0 ? (
        <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((lesson) => (
            <LessonCard key={lesson.lessonId} lesson={lesson} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Only your own lessons match on this page. You can&apos;t book
          yourself: try other filters or another page.
        </p>
      )}
    </section>
  )
}
