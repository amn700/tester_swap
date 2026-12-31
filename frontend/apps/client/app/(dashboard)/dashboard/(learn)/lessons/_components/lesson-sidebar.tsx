"use client"

import { VideoCameraIcon } from "@phosphor-icons/react"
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
import type { MySlot } from "@/lib/calendar-api"
import { formatCategory } from "@/lib/lesson-categories"
import type { CurrentUser } from "@/lib/user-api"

import { formatDateTimeRange } from "../../../_components/home-data"
import type { LessonFormInput } from "./lesson-schema"

function CardLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm font-medium text-muted-foreground">
      {children}
    </p>
  )
}

export function LessonPreview({
  values,
  teacher,
  nextSlot,
}: {
  values: LessonFormInput
  teacher: CurrentUser | null
  nextSlot?: MySlot
}) {
  return (
    <Card className="gap-4 px-(--card-spacing) pb-(--card-spacing)!">
      <div className="flex flex-col gap-1">
        <CardLabel>Preview</CardLabel>
        <p className="text-sm text-muted-foreground">
          How learners will see your lesson in Discover.
        </p>
      </div>
      <Card>
        <CardHeader className="grid-cols-[auto_1fr_auto] items-center gap-3">
          <UserAvatar
            size="lg"
            userId={teacher?.id}
            avatarUrl={teacher?.avatarUrl}
          />
          <span className="col-start-2 min-w-0 truncate font-medium">
            {teacher?.displayName || teacher?.username || "Your name"}
          </span>
          {values.category && (
            <Badge
              variant="outline"
              className="text-muted-foreground col-start-3"
            >
              {formatCategory(values.category)}
            </Badge>
          )}
          <CardTitle className="col-span-3 mt-2 min-w-0 text-base font-semibold wrap-anywhere">
            {values.title?.trim() || "Your lesson title"}
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {values.description?.trim() ||
              "A short description of your lesson."}
          </p>
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <VideoCameraIcon className="size-3.5" />
              {values.videoCall ? "Video call" : "No video call"}
            </span>
            <span>
              {nextSlot
                ? `Next free time: ${formatDateTimeRange(nextSlot.startsAt, nextSlot.endsAt)}`
                : "No free time yet"}
            </span>
          </div>
        </CardContent>

        <CardFooter className="border-t border-border pt-(--card-spacing)">
          <span className="text-sm text-muted-foreground">Preview only</span>
        </CardFooter>
      </Card>
    </Card>
  )
}

export function LessonReview({
  values,
  freeSlots,
  onEdit,
  onEditAvailability,
}: {
  values: LessonFormInput
  freeSlots: MySlot[] | null
  onEdit: (step: number) => void
  onEditAvailability: () => void
}) {
  return (
    <div className="flex flex-col divide-y divide-border">
      <ReviewSection title="Basics" onEdit={() => onEdit(1)}>
        <ReviewRow label="Title">{values.title}</ReviewRow>
        <ReviewRow label="Category">
          {values.category && formatCategory(values.category)}
        </ReviewRow>
        <ReviewRow label="Description">{values.description}</ReviewRow>
      </ReviewSection>
      <ReviewSection title="Session" onEdit={() => onEdit(2)}>
        <ReviewRow label="Video call">
          {values.videoCall ? "Included" : "Not included"}
        </ReviewRow>
      </ReviewSection>
      <ReviewSection title="Availability" onEdit={onEditAvailability}>
        <ReviewRow label="Open times">
          {!freeSlots
            ? "Not loaded"
            : freeSlots[0]
              ? `${freeSlots.length}, next ${formatDateTimeRange(freeSlots[0].startsAt, freeSlots[0].endsAt)}`
              : "None yet. Learners can’t book until you add one."}
        </ReviewRow>
      </ReviewSection>
    </div>
  )
}

function ReviewSection({
  title,
  onEdit,
  children,
}: {
  title: string
  onEdit: () => void
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3 py-5 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">{title}</h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onEdit}
          aria-label={`Edit ${title.toLowerCase()}`}
        >
          Edit
        </Button>
      </div>
      <dl className="flex flex-col gap-2.5">{children}</dl>
    </section>
  )
}

function ReviewRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-x-4 gap-y-0.5 text-sm sm:grid-cols-[8rem_1fr]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  )
}

export function SectionHeader({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="font-heading text-base font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
