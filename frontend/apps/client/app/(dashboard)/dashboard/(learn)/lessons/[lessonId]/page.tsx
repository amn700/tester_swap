import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  CaretLeftIcon,
  ChatsCircleIcon,
  PencilSimpleLineIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react/dist/ssr"
import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { StarRating } from "@workspace/ui/components/star-rating"

import { UserAvatar } from "@/components/user-avatar"
import { ApiError } from "@/lib/api-client"
import { getTeacherFreeSlots } from "@/lib/calendar-api"
import { getLesson, type Lesson } from "@/lib/lesson-api"
import { formatCategory } from "@/lib/lesson-categories"
import {
  getUserRating,
  getUserReviews,
  type UserRating,
} from "@/lib/review-api"

import { FriendButton } from "../../../../_shared/components/friend-button"

import {
  LessonBookingPanel,
  LessonReviews,
  type PublicResult,
} from "./_components/lesson-public-info"

export const metadata: Metadata = {
  title: "Lesson details",
}

function LoadError({ message, code }: { message: string; code?: string }) {
  return (
    <Card role="alert">
      <CardHeader>
        <CardTitle>Could not load this lesson</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p>{message}</p>
        {code && (
          <p className="text-sm text-muted-foreground">Error code: {code}</p>
        )}
        <Link
          href="/dashboard/discover"
          className="w-fit text-sm font-medium text-primary underline"
        >
          Back to Discover
        </Link>
      </CardContent>
    </Card>
  )
}

async function loadPublicData<T>(
  request: Promise<T>
): Promise<PublicResult<T>> {
  try {
    return { value: await request, error: null }
  } catch (error) {
    if (error instanceof ApiError) {
      return { value: null, error: error.code }
    }

    if (error instanceof TypeError) {
      return { value: null, error: "NETWORK_ERROR" }
    }

    throw error
  }
}

function LessonHeader({
  lesson,
  rating,
}: {
  lesson: Lesson
  rating: PublicResult<UserRating>
}) {
  const statusLabel = {
    DRAFT: "Draft",
    ACTIVE: "Open for booking",
    PAUSED: "Paused",
  }[lesson.status]
  const average = rating.error === null ? rating.value.average : null
  const count = rating.error === null ? rating.value.count : 0

  return (
    <header className="flex flex-col gap-5 rounded-xl border bg-card p-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{formatCategory(lesson.category)}</Badge>
        <Badge variant="outline" className="gap-1">
          {lesson.videoCall ? (
            <VideoCameraIcon aria-hidden />
          ) : (
            <ChatsCircleIcon aria-hidden />
          )}
          {lesson.videoCall
            ? "Video call and screen sharing"
            : "Chat and canvas"}
        </Badge>
        <Badge
          variant={
            lesson.status === "ACTIVE"
              ? "default"
              : lesson.status === "PAUSED"
                ? "destructive"
                : "secondary"
          }
        >
          {statusLabel}
        </Badge>
      </div>

      <h1 className="text-2xl font-bold tracking-tight wrap-anywhere md:text-4xl">
        {lesson.title}
      </h1>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
        <Link
          href={`/dashboard/people/${encodeURIComponent(lesson.teacherId)}`}
          className="group/teacher flex min-w-0 items-center gap-3"
        >
          <UserAvatar
            size="lg"
            userId={lesson.teacherId}
            avatarUrl={lesson.teacherAvatarUrl}
          />
          <span className="grid min-w-0 gap-0.5">
            <span className="text-xs text-muted-foreground">Taught by</span>
            <span className="truncate font-medium underline-offset-4 group-hover/teacher:underline">
              {lesson.teacherName}
            </span>
            {average !== null && count > 0 ? (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <StarRating value={average} />
                {average.toFixed(1)}, {count}{" "}
                {count === 1 ? "review" : "reviews"}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">New teacher</span>
            )}
          </span>
        </Link>
        <FriendButton userId={lesson.teacherId} name={lesson.teacherName} />
      </div>
    </header>
  )
}

function LessonAbout({ lesson }: { lesson: Lesson }) {
  const included = [
    { icon: ChatsCircleIcon, label: "Live chat with your teacher" },
    {
      icon: PencilSimpleLineIcon,
      label: "A shared canvas to draw and explain",
    },
    ...(lesson.videoCall
      ? [{ icon: VideoCameraIcon, label: "Video call and screen sharing" }]
      : []),
  ]

  return (
    <section className="flex flex-col gap-6" aria-labelledby="about-title">
      <div className="flex flex-col gap-3">
        <h2 id="about-title" className="text-xl font-semibold">
          About this lesson
        </h2>
        <p className="leading-7 wrap-anywhere whitespace-pre-wrap text-foreground/90">
          {lesson.description}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-medium text-muted-foreground">
          In every session
        </h3>
        <ul
          className={
            lesson.videoCall
              ? "grid gap-2 sm:grid-cols-3"
              : "grid gap-2 sm:grid-cols-2"
          }
        >
          {included.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2 rounded-lg border bg-card p-3 text-sm"
            >
              <Icon aria-hidden className="size-5 shrink-0 text-primary" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ lessonId: string }>
}) {
  const { lessonId } = await params

  try {
    const lesson = await getLesson(lessonId)
    const [slots, rating, reviews] = await Promise.all([
      loadPublicData(getTeacherFreeSlots(lesson.teacherId)),
      loadPublicData(getUserRating(lesson.teacherId)),
      loadPublicData(getUserReviews(lesson.teacherId)),
    ])

    return (
      <div className="flex flex-1 flex-col gap-6">
        <Link
          href="/dashboard/discover"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          <CaretLeftIcon aria-hidden className="size-3.5" />
          Back to Discover
        </Link>
        <LessonHeader lesson={lesson} rating={rating} />
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex min-w-0 flex-col gap-10">
            <LessonAbout lesson={lesson} />
            <LessonReviews rating={rating} reviews={reviews} />
          </div>
          <LessonBookingPanel
            lessonId={lesson.id}
            teacherId={lesson.teacherId}
            bookable={lesson.status === "ACTIVE"}
            slots={slots}
          />
        </div>
      </div>
    )
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound()
    }

    if (error instanceof ApiError) {
      return (
        <LoadError
          message="This lesson didn’t load. Try again in a moment."
          code={error.code}
        />
      )
    }

    if (error instanceof TypeError) {
      return (
        <LoadError message="Couldn’t reach SkillSwap. Check your connection and try again." />
      )
    }

    throw error
  }
}
