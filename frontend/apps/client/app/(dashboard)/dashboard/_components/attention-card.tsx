"use client"

import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { UserAvatar } from "@/components/user-avatar"

import { useFriends } from "../../_shared/components/friends-provider"

import {
  DASHBOARD_CARD,
  formatDateTimeRange,
  type DashboardSession,
} from "./home-data"

export function AttentionCard({
  items,
  pendingBookingId,
  pendingAction,
  onConfirm,
  onCancel,
}: {
  items: DashboardSession[]
  pendingBookingId: string | null
  pendingAction: "confirm" | "cancel" | null
  onConfirm: (bookingId: string) => void
  onCancel: (bookingId: string) => void
}) {
  const { data, acceptRequest, declineRequest, isBusy } = useFriends()
  const friendRequests = data?.incoming ?? []
  const isEmpty = items.length === 0 && friendRequests.length === 0

  return (
    <Card className={DASHBOARD_CARD}>
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Needs your attention
        </CardTitle>
      </CardHeader>
      <CardContent className="gap-0">
        {isEmpty ? (
          <p className="text-muted-foreground">You&apos;re all caught up.</p>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li
                key={item.booking.id}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <UserAvatar
                  userId={item.partnerId}
                  avatarUrl={item.partnerAvatarUrl}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate">
                    <span className="font-semibold">{item.partnerName}</span>{" "}
                    requested{" "}
                    <Link
                      href={`/dashboard/sessions/${encodeURIComponent(item.booking.id)}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {item.booking.lessonTitle}
                    </Link>
                  </p>
                  <p className="truncate text-xs/relaxed text-muted-foreground">
                    {formatDateTimeRange(
                      item.booking.startsAt,
                      item.booking.endsAt
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    disabled={pendingBookingId !== null}
                    onClick={() => onConfirm(item.booking.id)}
                  >
                    {pendingBookingId === item.booking.id &&
                    pendingAction === "confirm"
                      ? "Confirming…"
                      : "Confirm"}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={pendingBookingId !== null}
                    onClick={() => onCancel(item.booking.id)}
                  >
                    {pendingBookingId === item.booking.id &&
                    pendingAction === "cancel"
                      ? "Declining…"
                      : "Decline"}
                  </Button>
                </div>
              </li>
            ))}
            {friendRequests.map((request) => {
              const busy = isBusy(request.requestId) || isBusy(request.userId)
              return (
                <li
                  key={request.requestId}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <UserAvatar
                    userId={request.userId}
                    avatarUrl={request.avatarUrl}
                  />
                  <p className="min-w-0 flex-1 truncate">
                    <Link
                      href={`/dashboard/people/${encodeURIComponent(request.userId)}`}
                      className="font-semibold underline-offset-4 hover:underline"
                    >
                      {request.displayName}
                    </Link>{" "}
                    sent you a friend request
                  </p>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      disabled={busy}
                      onClick={() =>
                        void acceptRequest(
                          request.requestId,
                          request.displayName
                        )
                      }
                    >
                      Accept
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void declineRequest(
                          request.requestId,
                          request.displayName
                        )
                      }
                    >
                      Decline
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
