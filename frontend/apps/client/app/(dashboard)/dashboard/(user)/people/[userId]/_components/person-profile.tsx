"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChatCircleIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import { ApiError } from "@/lib/api-client"
import { searchTeachers, type DiscoverLesson } from "@/lib/discover-api"
import { formatCategory } from "@/lib/lesson-categories"
import {
  getUserRating,
  getUserReviews,
  type UserRating,
  type UserReview,
} from "@/lib/review-api"
import { getPublicUser, type PublicUser } from "@/lib/user-api"

import { FriendButton } from "../../../../../_shared/components/friend-button"
import { useFriends } from "../../../../../_shared/components/friends-provider"
import { ReportDialog } from "../../../../../_shared/components/report-dialog"
import { ProfileCard } from "../../../_components/profile-card"

const SHOWN_REVIEWS = 5
const MAX_SEARCH_LENGTH = 100

type Loaded<T> = T | null | undefined

async function getTeacherLessons(user: PublicUser) {
  const { teachers } = await searchTeachers({
    q: user.displayName.slice(0, MAX_SEARCH_LENGTH),
    category: "",
  })
  return teachers.find((teacher) => teacher.id === user.id)?.lessons ?? []
}

export function PersonProfile({ userId }: { userId: string }) {
  const { accessToken, currentUser } = useAuth()
  const { relationWith } = useFriends()
  const signedIn = accessToken !== null
  const [user, setUser] = useState<PublicUser | null>(null)
  const [error, setError] = useState<"missing" | "failed" | null>(null)
  const [lessons, setLessons] = useState<Loaded<DiscoverLesson[]>>(undefined)
  const [rating, setRating] = useState<Loaded<UserRating>>(undefined)
  const [reviews, setReviews] = useState<Loaded<UserReview[]>>(undefined)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (!accessToken) return

    const controller = new AbortController()
    getPublicUser(userId, accessToken, controller.signal)
      .then((next) => {
        setUser(next)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return
        const isMissing =
          loadError instanceof ApiError &&
          (loadError.status === 404 || loadError.status === 400)
        setError(isMissing ? "missing" : "failed")
      })
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, userId, retryCount])

  useEffect(() => {
    if (!user) return

    let active = true
    const keep =
      <T,>(set: (value: T | null) => void) =>
      (value: T | null) => {
        if (active) set(value)
      }
    getTeacherLessons(user)
      .catch(() => null)
      .then(keep(setLessons))
    getUserRating(user.id)
      .catch(() => null)
      .then(keep(setRating))
    getUserReviews(user.id)
      .then((page) => page.content)
      .catch(() => null)
      .then(keep(setReviews))
    return () => {
      active = false
    }
  }, [user])

  if (!user) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 text-sm">
          {error === "missing" ? (
            <>
              <p role="alert">This member doesn’t exist or has left.</p>
              <Link
                href="/dashboard/discover?view=people"
                className="font-medium text-primary underline"
              >
                Find other people
              </Link>
            </>
          ) : error === "failed" ? (
            <>
              <p role="alert">Could not load this profile.</p>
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
            <p role="status">Loading profile…</p>
          )}
        </CardContent>
      </Card>
    )
  }

  const name = user.displayName || user.username
  const isSelf = currentUser?.id === user.id
  const isFriend = relationWith(user.id)?.status === "friends"

  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">
        {isSelf ? "Your public profile" : "Member profile"}
      </h1>
      <ProfileCard user={user}>
        {!isSelf && (
          <div className="flex flex-wrap items-center gap-3">
            {isFriend && (
              <Button
                nativeButton={false}
                render={
                  <Link
                    href={`/dashboard/friends?with=${encodeURIComponent(user.id)}`}
                  >
                    <ChatCircleIcon /> Message
                  </Link>
                }
              />
            )}
            <FriendButton userId={user.id} name={name} manage />
            <ReportDialog key={user.id} userId={user.id} name={name} />
          </div>
        )}
      </ProfileCard>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Published lessons</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <LoadedList
              items={lessons}
              empty="No published lessons yet."
              failed="Could not load the lessons."
            >
              {(lesson) => (
                <li key={lesson.lessonId} className="flex flex-col gap-0.5">
                  <Link
                    href={`/dashboard/lessons/${encodeURIComponent(lesson.lessonId)}`}
                    className="font-medium wrap-anywhere underline-offset-4 hover:underline"
                  >
                    {lesson.title}
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {formatCategory(lesson.category)},{" "}
                    {lesson.nextSlotId ? "has free times" : "no free time yet"}
                  </span>
                </li>
              )}
            </LoadedList>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              Reviews
              {rating && rating.average !== null && (
                <span className="font-normal text-muted-foreground">
                  {" "}
                  {rating.average.toFixed(1)} out of 5 ({rating.count})
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <LoadedList
              items={reviews?.slice(0, SHOWN_REVIEWS) ?? reviews}
              empty="No reviews yet."
              failed="Could not load the reviews."
            >
              {(review) => (
                <li key={review.id} className="flex items-start gap-3">
                  <UserAvatar
                    userId={review.reviewerId}
                    avatarUrl={review.reviewerAvatarUrl}
                  />
                  <div className="min-w-0">
                    <p>
                      <span className="font-medium">{review.reviewerName}</span>{" "}
                      <span className="text-muted-foreground">
                        gave {review.stars} out of 5
                      </span>
                    </p>
                    {review.comment && (
                      <p className="wrap-anywhere whitespace-pre-wrap">
                        {review.comment}
                      </p>
                    )}
                  </div>
                </li>
              )}
            </LoadedList>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function LoadedList<T>({
  items,
  empty,
  failed,
  children,
}: {
  items: Loaded<T[]>
  empty: string
  failed: string
  children: (item: T) => React.ReactNode
}) {
  if (items === undefined) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading…
      </p>
    )
  }
  if (items === null) {
    return (
      <p role="alert" className="text-destructive">
        {failed}
      </p>
    )
  }
  return items.length === 0 ? (
    <p className="text-muted-foreground">{empty}</p>
  ) : (
    <ul className="flex flex-col gap-3">{items.map(children)}</ul>
  )
}
