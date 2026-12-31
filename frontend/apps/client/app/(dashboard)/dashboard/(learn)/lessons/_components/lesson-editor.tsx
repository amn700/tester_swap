"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { CaretLeftIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"

import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import { getLesson, type Lesson } from "@/lib/lesson-api"

import { AvailabilityProvider } from "../../../../_shared/components/availability-provider"
import { LessonForm } from "./lesson-form"

export function LessonEditor() {
  const pathname = usePathname()
  const [lessonId] = useState(() => {
    const id = /\/lessons\/([^/]+)\/edit$/.exec(pathname)?.[1]
    return id ? decodeURIComponent(id) : null
  })

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/dashboard/lessons"
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <CaretLeftIcon className="size-3.5" />
          My lessons
        </Link>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {lessonId ? "Edit lesson" : "Create a lesson"}
          </h1>
          <p className="text-muted-foreground">
            {lessonId
              ? "Sessions already booked are kept when you change a lesson."
              : "Share a skill you know with members who want to learn it."}
          </p>
        </div>
      </div>
      <AvailabilityProvider>
        {lessonId ? <ExistingLesson lessonId={lessonId} /> : <LessonForm />}
      </AvailabilityProvider>
    </div>
  )
}

function ExistingLesson({ lessonId }: { lessonId: string }) {
  const { accessToken, currentUser } = useAuth()
  const signedIn = accessToken !== null
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [isOwn, setIsOwn] = useState(false)
  const [error, setError] = useState<"missing" | "failed" | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (!accessToken) return

    let active = true
    getLesson(lessonId, accessToken)
      .then((next) => {
        if (!active) return
        setLesson(next)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        const isMissing =
          loadError instanceof ApiError &&
          (loadError.status === 404 || loadError.status === 400)
        setError(isMissing ? "missing" : "failed")
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, lessonId, retryCount])

  if (!isOwn && lesson && currentUser?.id === lesson.teacherId) setIsOwn(true)
  if (lesson && isOwn) return <LessonForm lesson={lesson} />

  const isForeign = lesson && currentUser && currentUser.id !== lesson.teacherId

  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-3 text-sm">
        {error === "missing" || isForeign ? (
          <p role="alert">This lesson doesn’t exist or isn’t yours to edit.</p>
        ) : error === "failed" ? (
          <>
            <p role="alert">Could not load this lesson.</p>
            <Button
              variant="outline"
              onClick={() => {
                setError(null)
                setRetryCount((count) => count + 1)
              }}
            >
              Retry
            </Button>
          </>
        ) : (
          <p role="status">Loading your lesson…</p>
        )}
      </CardContent>
    </Card>
  )
}
