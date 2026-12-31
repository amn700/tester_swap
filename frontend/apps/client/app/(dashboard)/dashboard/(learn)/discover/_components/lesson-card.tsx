"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { UserAvatar } from "@/components/user-avatar"
import { formatTeacherRating, type DiscoverLesson } from "@/lib/discover-api"
import { formatCategory } from "@/lib/lesson-categories"

import { FriendButton } from "../../../../_shared/components/friend-button"

function formatSlot(startsAt: string, endsAt: string, useLocalTime: boolean) {
  const timeZone = useLocalTime ? undefined : "UTC"
  const start = new Date(startsAt)
  const end = new Date(endsAt)
  const date = new Intl.DateTimeFormat("en", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(start)
  const time = new Intl.DateTimeFormat("en", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  })

  return `${date}, ${time.format(start)}–${time.format(end)}`
}

export function LessonCard({ lesson }: { lesson: DiscoverLesson }) {
  const [useLocalTime, setUseLocalTime] = useState(false)

  useEffect(() => {
    setUseLocalTime(true)
  }, [])

  const startsAt = lesson.nextSlotStartsAt
  const endsAt = lesson.nextSlotEndsAt

  return (
    <Card>
      <CardHeader className="grid-cols-[auto_1fr_auto] items-center gap-3">
        <Link
          href={`/dashboard/people/${encodeURIComponent(lesson.teacherId)}`}
          className="group/teacher col-span-2 flex min-w-0 items-center gap-3 rounded-md"
        >
          <UserAvatar
            size="lg"
            userId={lesson.teacherId}
            avatarUrl={lesson.teacherAvatarUrl}
          />
          <span className="grid min-w-0">
            <span className="truncate font-medium underline-offset-4 group-hover/teacher:underline">
              {lesson.teacherName}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {formatTeacherRating(lesson.rating, lesson.ratingCount)}
            </span>
          </span>
        </Link>
        <Badge
          variant="outline"
          className="text-muted-foreground col-start-3"
        >
          {formatCategory(lesson.category)}
        </Badge>
        <CardTitle className="col-span-3 mt-2 min-w-0 text-base font-semibold wrap-anywhere">
          {lesson.title}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <p className="text-sm wrap-anywhere text-muted-foreground">
            {lesson.description}
          </p>
        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
          <p>{lesson.videoCall ? "Video call" : "No video call"}</p>
          <p>
            {startsAt && endsAt ? (
              <>
                Next free time:{" "}
                <time dateTime={startsAt}>
                  {formatSlot(startsAt, endsAt, useLocalTime)}
                </time>
              </>
            ) : (
              "No free time yet"
            )}
          </p>
        </div>
      </CardContent>

      <CardFooter className="gap-2 border-t border-border pt-(--card-spacing)">
        <FriendButton userId={lesson.teacherId} name={lesson.teacherName} />
        <Button
          className="ml-auto"
          data-tutorial="discover-lesson"
          nativeButton={false}
          render={
            <Link
              href={`/dashboard/lessons/${encodeURIComponent(lesson.lessonId)}`}
            >
              View lesson
            </Link>
          }
        />
      </CardFooter>
    </Card>
  )
}
