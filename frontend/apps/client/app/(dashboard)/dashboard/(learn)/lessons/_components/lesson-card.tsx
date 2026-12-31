import { VideoCameraIcon, PlusIcon } from "@phosphor-icons/react/ssr"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import Link from "next/link"

import type { Lesson, LessonStatus } from "@/lib/lesson-api"
import { formatCategory } from "@/lib/lesson-categories"

const statusStyles: Record<
  LessonStatus,
  { label: string; color: string; dot: string }
> = {
  ACTIVE: { label: "Active", color: "text-open", dot: "bg-current" },
  DRAFT: {
    label: "Draft",
    color: "text-muted-foreground",
    dot: "border border-current",
  },
  PAUSED: { label: "Paused", color: "text-destructive", dot: "bg-current" },
}

export type LessonAction = "publish" | "pause" | "delete"

export function LessonCard({
  lesson,
  isPending,
  onAction,
}: {
  lesson: Lesson
  isPending: boolean
  onAction: (lesson: Lesson, action: LessonAction) => void
}) {
  const status = statusStyles[lesson.status]
  const primaryAction = lesson.status === "ACTIVE" ? "pause" : "publish"

  return (
    <Card>
      <CardHeader className="grid-cols-[1fr_auto] items-center gap-2">
        <Badge variant="outline" className="px-2.5 text-muted-foreground">
          {formatCategory(lesson.category)}
        </Badge>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-xs font-medium",
            status.color
          )}
        >
          <span className={cn("size-2 rounded-full", status.dot)} />
          {status.label}
        </span>
        <CardTitle className="col-span-2 mt-3 min-w-0 text-xl font-semibold wrap-anywhere">
          {lesson.title}
        </CardTitle>
      </CardHeader>

      <CardContent className="gap-4">
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {lesson.description}
        </p>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <VideoCameraIcon className="size-3.5" />
            {lesson.videoCall ? "Video call" : "No video call"}
          </span>
        </div>
      </CardContent>

      <CardFooter className="flex-wrap gap-2 border-t border-border pt-(--card-spacing)">
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() => onAction(lesson, primaryAction)}
        >
          {isPending
            ? "Saving…"
            : primaryAction === "publish"
              ? "Publish"
              : "Pause"}
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={
            <Link
              href={`/dashboard/lessons/${encodeURIComponent(lesson.id)}/edit`}
              aria-label={`Edit ${lesson.title}`}
            >
              Edit
            </Link>
          }
        />
        <Button
          variant="ghost"
          className="text-muted-foreground hover:text-destructive"
          disabled={isPending}
          aria-label={`Delete ${lesson.title}`}
          onClick={() => onAction(lesson, "delete")}
        >
          Delete
        </Button>
        {lesson.status === "ACTIVE" && (
          <Button
            variant="link"
            nativeButton={false}
            className="ml-auto"
            render={<Link href={`/dashboard/lessons/${lesson.id}`}>View</Link>}
          />
        )}
        {lesson.status !== "ACTIVE" && (
          <span className="ml-auto text-xs text-muted-foreground">
            {lesson.status === "DRAFT"
              ? "Not published"
              : "Not visible in Discover"}
          </span>
        )}
      </CardFooter>
    </Card>
  )
}

export function CreateLessonCard() {
  return (
    <Button
      className="h-full border border-dashed border-border"
      variant={"ghost"}
      nativeButton={false}
      render={
        <Link
          href="/dashboard/lessons/new"
          data-tutorial="create-lesson"
          className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card/40 p-8 text-center transition-colors hover:border-primary/50 hover:bg-card"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-swap-mint/15 group-hover:text-swap-mint">
            <PlusIcon className="size-5" />
          </span>
          <span className="mt-1 font-heading text-lg font-semibold">
            Create a lesson
          </span>
          <span className="text-sm wrap-break-word text-muted-foreground">
            Share a skill and help other learners.
          </span>
        </Link>
      }
    />
  )
}
