"use client"

import { useState } from "react"
import Link from "next/link"
import {
  BellIcon,
  CalendarCheckIcon,
  CalendarPlusIcon,
  CalendarXIcon,
  CheckCircleIcon,
  HourglassIcon,
  PauseCircleIcon,
  StarIcon,
  type Icon,
} from "@phosphor-icons/react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@workspace/ui/components/popover"

import { UserAvatar } from "@/components/user-avatar"
import { usePublicUser } from "@/hooks/use-public-user"
import { useAuth } from "@/components/auth-provider"
import { useBookingSummary } from "@/hooks/use-booking-summary"
import {
  parsePayload,
  type AppNotification,
  type ParsedNotification,
} from "@/lib/notification-api"
import {
  describeNotification,
  type NotificationIcon,
} from "@/lib/notification-text"
import { cn } from "@/lib/utils"

import { useFriends } from "./friends-provider"
import { useNotifications } from "./notifications-provider"

const ICONS: Record<NotificationIcon, Icon> = {
  bell: BellIcon,
  "calendar-plus": CalendarPlusIcon,
  "calendar-check": CalendarCheckIcon,
  "calendar-x": CalendarXIcon,
  hourglass: HourglassIcon,
  check: CheckCircleIcon,
  star: StarIcon,
  pause: PauseCircleIcon,
}

function formatAge(createdAt: string) {
  const minutes = Math.floor(
    (Date.now() - new Date(createdAt).getTime()) / 60_000
  )
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
  if (minutes < 1) return "just now"
  if (minutes < 60) return format.format(-minutes, "minute")
  if (minutes < 24 * 60) return format.format(-Math.floor(minutes / 60), "hour")
  return format.format(-Math.floor(minutes / (24 * 60)), "day")
}

type RowProps = {
  notification: AppNotification
  newTab: boolean
  onOpen: (closes: boolean) => void
}

function NotificationRow(props: RowProps) {
  const parsed = parsePayload(props.notification)
  if (parsed.kind === "friend") {
    return (
      <FriendNotificationRow
        {...props}
        userId={parsed.userId}
        requestId={parsed.requestId}
      />
    )
  }
  return <DescribedNotificationRow {...props} parsed={parsed} />
}

function DescribedNotificationRow({
  parsed,
  ...props
}: RowProps & { parsed: ParsedNotification }) {
  const { currentUser } = useAuth()
  const names = useBookingSummary(
    parsed.kind === "booking" ? parsed.bookingId : null
  )
  const { icon, text, href } = describeNotification(
    parsed,
    names,
    currentUser?.id ?? null
  )
  const TypeIcon = ICONS[icon]
  return (
    <NotificationContent
      {...props}
      text={text}
      href={href}
      image={
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <TypeIcon className="size-4" aria-hidden />
        </span>
      }
    />
  )
}

function FriendNotificationRow({
  userId,
  requestId,
  ...props
}: RowProps & { userId: string; requestId: string }) {
  const {
    data,
    acceptRequest,
    declineRequest,
    isBusy: isFriendBusy,
  } = useFriends()
  const [isAnswering, setIsBusy] = useState(false)
  const isBusy = isAnswering || isFriendBusy(requestId) || isFriendBusy(userId)
  const request = data?.incoming.find((item) => item.requestId === requestId)
  const friend = data?.friends.find((item) => item.userId === userId)
  const known = request ?? friend
  const fetched = usePublicUser(known ? null : userId)
  const name = (known ?? fetched)?.displayName ?? "A member"
  const isRequest = props.notification.type === "FRIEND_REQUESTED"

  async function answer(
    action: (requestId: string, name: string) => Promise<boolean>
  ) {
    setIsBusy(true)
    if (await action(requestId, name)) props.onOpen(false)
    setIsBusy(false)
  }

  return (
    <NotificationContent
      {...props}
      image={
        <UserAvatar userId={userId} avatarUrl={(known ?? fetched)?.avatarUrl} />
      }
      text={
        isRequest
          ? `${name} sent you a friend request`
          : `${name} accepted your friend request`
      }
      href={
        request
          ? "/dashboard/friends"
          : `/dashboard/people/${encodeURIComponent(userId)}`
      }
      detail={
        isRequest && data && !request
          ? friend
            ? "You are friends"
            : "No longer pending"
          : undefined
      }
      actions={
        isRequest &&
        request && (
          <>
            <Button
              disabled={isBusy}
              aria-label={`Accept ${name}’s friend request`}
              onClick={() => void answer(acceptRequest)}
            >
              Accept
            </Button>
            <Button
              variant="outline"
              disabled={isBusy}
              aria-label={`Decline ${name}’s friend request`}
              onClick={() => void answer(declineRequest)}
            >
              Decline
            </Button>
          </>
        )
      }
    />
  )
}

function NotificationContent({
  notification,
  newTab,
  onOpen,
  image,
  text,
  href,
  detail,
  actions,
}: RowProps & {
  image: React.ReactNode
  text: string
  href?: string
  detail?: string
  actions?: React.ReactNode
}) {
  const unread = !notification.readAt
  const className =
    "flex w-full items-start gap-3 rounded-md p-2.5 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
  const content = (
    <>
      {image}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            "wrap-anywhere",
            unread ? "font-semibold" : "text-muted-foreground"
          )}
        >
          {text}
        </span>
        <span className="text-xs text-muted-foreground">
          <time dateTime={notification.createdAt}>
            {formatAge(notification.createdAt)}
          </time>
          {detail && <span className="ml-2">{detail}</span>}
        </span>
      </span>
      {unread && (
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary">
          <span className="sr-only">Unread</span>
        </span>
      )}
    </>
  )

  return (
    <>
      {href ? (
        <Link
          href={href}
          target={newTab ? "_blank" : undefined}
          className={className}
          onClick={() => onOpen(true)}
        >
          {content}
        </Link>
      ) : (
        <button
          type="button"
          className={className}
          onClick={() => onOpen(false)}
        >
          {content}
        </button>
      )}
      {actions && <div className="flex gap-2 pb-2.5 pl-13">{actions}</div>}
    </>
  )
}

export function NotificationBell({ newTab = false }: { newTab?: boolean }) {
  const {
    notifications,
    unreadCount,
    hasMore,
    isLoadingMore,
    error,
    load,
    loadMore,
    markRead,
    markAllRead,
  } = useNotifications()
  const { reload: reloadFriends } = useFriends()
  const [open, setOpen] = useState(false)
  const label =
    unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (nextOpen) {
          void load()
          void reloadFriends()
        }
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative size-8 rounded-[var(--client-control-radius)] max-md:size-11"
            aria-label={label}
            title="Notifications"
          >
            <BellIcon className="size-4 max-md:size-5" weight="bold" />
            {unreadCount > 0 && (
              <Badge className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] tabular-nums max-md:top-0.5 max-md:right-0.5">
                {unreadCount > 9 ? "9+" : unreadCount}
              </Badge>
            )}
          </Button>
        }
      />
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(22.5rem,calc(100vw-1.5rem))] gap-0 p-0"
      >
        <div className="flex h-12 items-center justify-between gap-2 border-b px-4">
          <PopoverTitle className="font-semibold">Notifications</PopoverTitle>
          {unreadCount > 0 && (
            <Button
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs"
              onClick={() => void markAllRead()}
            >
              Mark all as read
            </Button>
          )}
        </div>

        <div className="max-h-[min(24rem,60vh)] overflow-y-auto p-1.5">
          {error && (
            <div role="alert" className="flex items-center gap-3 p-2.5">
              <p className="flex-1 text-destructive">{error}</p>
              <Button variant="outline" size="sm" onClick={() => void load()}>
                Retry
              </Button>
            </div>
          )}
          {notifications === null ? (
            !error && (
              <p
                role="status"
                className="p-6 text-center text-muted-foreground"
              >
                Loading…
              </p>
            )
          ) : notifications.length === 0 ? (
            <p className="p-6 text-center text-muted-foreground">
              You’re all caught up.
            </p>
          ) : (
            <ul>
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <NotificationRow
                    notification={notification}
                    newTab={newTab}
                    onOpen={(closes) => {
                      void markRead(notification)
                      if (closes) setOpen(false)
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
          {notifications !== null && hasMore && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              disabled={isLoadingMore}
              onClick={() => void loadMore()}
            >
              {isLoadingMore ? "Loading older…" : "Show older"}
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
