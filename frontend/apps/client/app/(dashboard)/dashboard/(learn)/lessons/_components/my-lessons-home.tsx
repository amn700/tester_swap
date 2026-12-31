"use client"

import { toast } from "@workspace/ui/components/sonner"
import { useEffect, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"

import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import {
  deleteLesson,
  getMyLessons,
  pauseLesson,
  publishLesson,
  type Lesson,
} from "@/lib/lesson-api"

import { DeleteLessonDialog } from "./delete-lesson-dialog"
import { LessonsExplorer } from "./lessons-explorer"
import type { LessonAction } from "./lesson-card"

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    return {
      code: error.code,
      message: `The lesson request failed (${error.code}). Try again.`,
    }
  }

  if (error instanceof TypeError) {
    return {
      code: "NETWORK_ERROR",
      message: "Couldn’t reach SkillSwap. Check your connection and try again.",
    }
  }

  return {
    code: "UNKNOWN_ERROR",
    message: "An unexpected error occurred. Please try again.",
  }
}

function updateLesson(lessons: Lesson[], updated: Lesson) {
  return lessons.map((lesson) => (lesson.id === updated.id ? updated : lesson))
}

export function MyLessonsHome() {
  const { accessToken, isLoading: isAuthLoading } = useAuth()
  const [lessons, setLessons] = useState<Lesson[] | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<{
    code: string
    message: string
  } | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [pendingLessonId, setPendingLessonId] = useState<string | null>(null)
  const [lessonToDelete, setLessonToDelete] = useState<Lesson | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (isAuthLoading) {
      return
    }

    const controller = new AbortController()
    setIsLoading(true)
    setLoadError(null)

    getMyLessons(accessToken, controller.signal)
      .then(setLessons)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(describeError(error))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [accessToken, isAuthLoading, retryCount])

  async function removeLesson(lesson: Lesson) {
    if (!accessToken) return
    setPendingLessonId(lesson.id)
    try {
      await deleteLesson(lesson.id, accessToken)
      setLessons((current) =>
        current ? current.filter((item) => item.id !== lesson.id) : current
      )
      toast.success(`Deleted ${lesson.title}`)
    } finally {
      setPendingLessonId(null)
    }
  }

  async function changeStatus(lesson: Lesson, action: "publish" | "pause") {
    if (!accessToken) return
    setPendingLessonId(lesson.id)
    try {
      const updated =
        action === "publish"
          ? await publishLesson(lesson.id, accessToken)
          : await pauseLesson(lesson.id, accessToken)
      setLessons((current) =>
        current ? updateLesson(current, updated) : current
      )
      toast.success(
        action === "publish"
          ? `${lesson.title} is live in Discover`
          : `Paused ${lesson.title}`
      )
    } finally {
      setPendingLessonId(null)
    }
  }

  async function handleAction(lesson: Lesson, action: LessonAction) {
    setActionError(null)
    if (action === "delete") {
      setLessonToDelete(lesson)
      return
    }
    try {
      await changeStatus(lesson, action)
    } catch (error) {
      setActionError(describeError(error).message)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">My lessons</h1>
          <p className="text-muted-foreground">
            Manage the lessons you offer. Sessions you attend are in History.
          </p>
        </div>
      </div>

      {loadError ? (
        <Card role="alert">
          <CardContent className="flex flex-col gap-3">
            <p>{loadError.message}</p>
            <p className="text-sm text-muted-foreground">
              Error code: {loadError.code}
            </p>
            <Button
              variant="outline"
              className="w-fit"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : isLoading || !lessons ? (
        <Card>
          <CardContent>
            <p role="status">Loading your lessons…</p>
          </CardContent>
        </Card>
      ) : (
        <LessonsExplorer
          lessons={lessons}
          pendingLessonId={pendingLessonId}
          onAction={(lesson, action) => void handleAction(lesson, action)}
        />
      )}

      {actionError && (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      )}

      <DeleteLessonDialog
        lesson={lessonToDelete}
        onOpenChange={(open) => {
          if (!open) setLessonToDelete(null)
        }}
        onDelete={removeLesson}
        onPause={(lesson) => changeStatus(lesson, "pause")}
      />
    </div>
  )
}
