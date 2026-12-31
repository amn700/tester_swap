import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"
import { SessionBadge } from "@workspace/ui/components/session-badge"

import { UserAvatar } from "@/components/user-avatar"

import {
  DASHBOARD_CARD,
  formatDateTimeRange,
  type DashboardSession,
} from "./home-data"

export function ComingUpCard({
  sessions,
  onCancel,
}: {
  sessions: DashboardSession[]
  onCancel?: (session: DashboardSession) => void
}) {
  return (
    <Card className={DASHBOARD_CARD}>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Coming up</CardTitle>
      </CardHeader>
      <Separator />
      <CardContent>
        {sessions.length === 0 ? (
          <p className="text-muted-foreground">Nothing else booked yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {sessions.map((session) => (
              <li
                key={session.booking.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5 first:pt-0 last:pb-0"
              >
                <UserAvatar
                  userId={session.partnerId}
                  avatarUrl={session.partnerAvatarUrl}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {session.booking.lessonTitle}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatDateTimeRange(
                      session.booking.startsAt,
                      session.booking.endsAt
                    )}
                    , with {session.partnerName}
                  </p>
                </div>
                <div className="ml-auto flex shrink-0 items-center gap-1 max-sm:basis-full max-sm:pl-11">
                  <SessionBadge kind={session.kind} />
                  {onCancel && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={`Cancel ${session.booking.lessonTitle} with ${session.partnerName}`}
                      onClick={() => onCancel(session)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
