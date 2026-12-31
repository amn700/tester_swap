import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@workspace/ui/components/card"

import { UserAvatar } from "@/components/user-avatar"
import { formatTeacherRating, type Teacher } from "@/lib/discover-api"

import { FriendButton } from "../../../../_shared/components/friend-button"

const SHOWN_LESSONS = 3

export function PersonCard({ teacher }: { teacher: Teacher }) {
  const profileHref = `/dashboard/people/${encodeURIComponent(teacher.id)}`
  const hiddenLessons = teacher.lessons.length - SHOWN_LESSONS

  return (
    <Card>
      <CardHeader>
        <Link
          href={profileHref}
          className="group/teacher flex min-w-0 items-center gap-3 rounded-md"
        >
          <UserAvatar
            userId={teacher.id}
            avatarUrl={teacher.avatarUrl}
            className="size-12"
          />
          <span className="grid min-w-0">
            <span className="truncate text-base font-semibold underline-offset-4 group-hover/teacher:underline">
              {teacher.name}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {formatTeacherRating(teacher.rating, teacher.ratingCount)}
            </span>
          </span>
        </Link>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <p className="text-xs text-muted-foreground">Teaches</p>
        <ul className="flex flex-col gap-1 text-sm">
          {teacher.lessons.slice(0, SHOWN_LESSONS).map((lesson) => (
            <li key={lesson.lessonId} className="truncate">
              <Link
                href={`/dashboard/lessons/${encodeURIComponent(lesson.lessonId)}`}
                className="underline-offset-4 hover:underline"
              >
                {lesson.title}
              </Link>
            </li>
          ))}
        </ul>
        {hiddenLessons > 0 && (
          <p className="text-xs text-muted-foreground">
            and {hiddenLessons} more
          </p>
        )}
      </CardContent>
      <CardFooter className="flex-wrap gap-2 border-t border-border pt-(--card-spacing)">
        <FriendButton userId={teacher.id} name={teacher.name} />
        <Button
          variant="ghost"
          className="ml-auto"
          nativeButton={false}
          render={<Link href={profileHref}>View profile</Link>}
        />
      </CardFooter>
    </Card>
  )
}
