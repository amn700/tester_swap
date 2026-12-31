"use client"

import { useState } from "react"
import Link from "next/link"
import { PlusIcon } from "@phosphor-icons/react/dist/ssr"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { cn } from "@workspace/ui/lib/utils"

import type { Lesson, LessonStatus } from "@/lib/lesson-api"

import { CreateLessonCard, LessonCard, type LessonAction } from "./lesson-card"
import { LESSON_FILTERS, type LessonFilter } from "./lessons-data"

const filterToStatus: Record<Exclude<LessonFilter, "All">, LessonStatus> = {
  Active: "ACTIVE",
  Drafts: "DRAFT",
  Paused: "PAUSED",
}

export function LessonsExplorer({
  lessons,
  pendingLessonId,
  onAction,
}: {
  lessons: Lesson[]
  pendingLessonId: string | null
  onAction: (lesson: Lesson, action: LessonAction) => void
}) {
  const [filter, setFilter] = useState<LessonFilter>("All")

  if (lessons.length === 0) {
    return <NoLessons />
  }

  const visible =
    filter === "All"
      ? lessons
      : lessons.filter((lesson) => lesson.status === filterToStatus[filter])

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {LESSON_FILTERS.map((item) => {
          const active = filter === item
          return (
            <Button
              key={item}
              variant={active ? "default" : "outline"}
              className={cn(
                "h-9 rounded-full px-4",
                !active && "bg-transparent"
              )}
              onClick={() => setFilter(item)}
            >
              {item}
            </Button>
          )
        })}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-muted-foreground">
          No lessons here yet.
        </p>
      ) : (
        <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filter === "All" && <CreateLessonCard />}
          {visible.map((lesson) => (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              isPending={pendingLessonId === lesson.id}
              onAction={onAction}
            />
          ))}
        </div>
      )}
    </>
  )
}

function NoLessons() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <PlusIcon />
        </EmptyMedia>
        <EmptyTitle>No lessons yet</EmptyTitle>
        <EmptyDescription>
          Create a lesson and open some time in your calendar, and learners can
          find you in Discover.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          nativeButton={false}
          data-tutorial="create-lesson"
          render={<Link href={"/dashboard/lessons/new"}>Create lesson</Link>}
        />
      </EmptyContent>
    </Empty>
  )
}
