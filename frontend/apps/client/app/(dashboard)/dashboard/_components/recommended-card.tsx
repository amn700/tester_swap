"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { StarIcon } from "@phosphor-icons/react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import {
  formatTeacherRating,
  searchLessons,
  type DiscoverLesson,
} from "@/lib/discover-api"
import { formatCategory } from "@/lib/lesson-categories"

import { DASHBOARD_CARD } from "./home-data"

const SHOWN = 3
const FETCHED = 12

export function RecommendedCard() {
  const { currentUser } = useAuth()
  const myId = currentUser?.id
  const [lessons, setLessons] = useState<DiscoverLesson[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!myId) return
    let active = true
    searchLessons(
      {
        q: "",
        category: "",
        videoCall: "",
        availableOnly: true,
        sort: "TOP_RATED",
        page: 0,
      },
      FETCHED
    )
      .then((page) => {
        if (!active) return
        setLessons(
          page.content
            .filter((lesson) => lesson.teacherId !== myId)
            .slice(0, SHOWN)
        )
        setFailed(false)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [myId])

  return (
    <Card className={DASHBOARD_CARD}>
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Recommended for you
        </CardTitle>
        <CardDescription>
          Top-rated lessons with open time slots.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {failed ? (
          <p role="alert" className="text-sm text-muted-foreground">
            Recommendations couldn&apos;t be loaded.
          </p>
        ) : lessons === null ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading recommendations…
          </p>
        ) : lessons.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No lessons have open time slots right now.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {lessons.map((lesson) => (
              <li
                key={lesson.lessonId}
                className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <UserAvatar
                  userId={lesson.teacherId}
                  avatarUrl={lesson.teacherAvatarUrl}
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/dashboard/lessons/${encodeURIComponent(lesson.lessonId)}`}
                    className="block truncate font-medium underline-offset-4 hover:underline"
                  >
                    {lesson.title}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {lesson.teacherName}, {formatCategory(lesson.category)}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                  {lesson.rating !== null && (
                    <StarIcon
                      aria-hidden
                      weight="fill"
                      className="size-3.5 text-amber-400"
                    />
                  )}
                  {formatTeacherRating(lesson.rating, lesson.ratingCount)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/dashboard/discover"
          className="w-fit text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Browse all lessons in Discover
        </Link>
      </CardContent>
    </Card>
  )
}
