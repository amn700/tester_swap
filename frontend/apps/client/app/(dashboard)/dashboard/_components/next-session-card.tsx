import Link from "next/link"
import { CalendarBlankIcon, EmptyIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { SessionBadge } from "@workspace/ui/components/session-badge"

import { UserAvatar } from "@/components/user-avatar"
import { cn } from "@/lib/utils"

import {
  getRoomHref,
  getRoomOpensAt,
} from "../../_shared/components/booking-actions"

import {
  DASHBOARD_CARD,
  formatDateTimeRange,
  isToday,
  type DashboardSession,
} from "./home-data"

export function NextSessionCard({
  session,
  now,
  onCancel,
  onComplete,
  isCompleting = false,
}: {
  session?: DashboardSession
  now: number
  onCancel?: () => void
  onComplete?: () => void
  isCompleting?: boolean
}) {
  if (session === undefined) {
    return (
      <Empty className="border border-dashed bg-card/50">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <EmptyIcon />
          </EmptyMedia>
          <EmptyTitle>No upcoming sessions</EmptyTitle>
          <EmptyDescription>
            Book a lesson to learn something, or open time in your calendar so
            learners can book you.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row flex-wrap justify-center">
          <Button
            nativeButton={false}
            render={<Link href="/dashboard/discover" />}
          >
            Find a lesson
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/dashboard/calendar" />}
          >
            Open time
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  const { booking } = session
  const startsAt = new Date(booking.startsAt)
  const hasStarted = now >= startsAt.getTime()
  const roomOpensAt = getRoomOpensAt(booking)
  const canJoin = now >= roomOpensAt.getTime()

  return (
    <Card
      className={cn(
        DASHBOARD_CARD,
        "min-w-0 border-l-4",
        session.kind === "teaching" ? "border-l-teaching" : "border-l-learning"
      )}
    >
      <CardHeader className="gap-1.5">
        <p className="text-sm text-muted-foreground">
          {hasStarted
            ? "Happening now"
            : isToday(startsAt)
              ? "Your next session, today"
              : "Your next session"}
        </p>
        <CardTitle className="text-xl leading-tight font-semibold wrap-anywhere">
          <Link
            href={`/dashboard/sessions/${encodeURIComponent(booking.id)}`}
            className="underline-offset-4 hover:underline"
          >
            {booking.lessonTitle}
          </Link>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar
            size="lg"
            userId={session.partnerId}
            avatarUrl={session.partnerAvatarUrl}
          />
          <div className="grid min-w-0 gap-0.5">
            <p className="truncate text-sm font-medium">
              {session.partnerName}
            </p>
            <p className="truncate text-muted-foreground">
              {session.kind === "teaching" ? "Your learner" : "Your teacher"}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="flex min-w-0 items-start gap-2 text-sm">
            <CalendarBlankIcon
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <time dateTime={booking.startsAt} className="min-w-0 wrap-anywhere">
              {formatDateTimeRange(booking.startsAt, booking.endsAt)}
            </time>
          </p>
          <div className="flex flex-wrap gap-1.5">
            <SessionBadge kind={session.kind} />
            <span className="inline-flex h-6 items-center rounded-full border border-border px-2.5 text-xs text-muted-foreground">
              {booking.videoCall ? "Video call" : "No video call"}
            </span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex-wrap justify-end gap-2 border-border/60 bg-transparent">
        {!canJoin && (
          <p className="mr-auto text-sm text-muted-foreground">
            Room opens at{" "}
            {roomOpensAt.toLocaleTimeString(undefined, {
              hour: "numeric",
              minute: "2-digit",
            })}
          </p>
        )}
        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            className="text-muted-foreground hover:text-destructive"
            onClick={onCancel}
            aria-label={`Cancel session: ${booking.lessonTitle} with ${session.partnerName}`}
          >
            Cancel session
          </Button>
        )}
        {onComplete && (
          <Button
            type="button"
            variant="outline"
            disabled={isCompleting}
            onClick={onComplete}
          >
            {isCompleting ? "Saving…" : "Mark as done"}
          </Button>
        )}
        {canJoin && (
          <Button
            nativeButton={false}
            render={<Link href={getRoomHref(booking)} />}
          >
            Join room
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
