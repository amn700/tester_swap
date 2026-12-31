"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { MagnifyingGlassIcon, UserPlusIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

import { UserAvatar } from "@/components/user-avatar"
import type { Friend, FriendRequest } from "@/lib/friends-api"

import { useDirectMessages } from "../../../../_shared/components/direct-messages-provider"
import { FriendButton } from "../../../../_shared/components/friend-button"
import type { useFriends } from "../../../../_shared/components/friends-provider"
import { formatDay, formatTime, isToday } from "./message-time"

export function FriendsList({
  data,
  error,
  onRetry,
  openId,
}: Pick<ReturnType<typeof useFriends>, "data" | "error"> & {
  onRetry: () => void
  openId: string | null
}) {
  const { latest, loadLatest } = useDirectMessages()
  const [query, setQuery] = useState("")

  useEffect(() => {
    if (data) loadLatest(data.friends.map(({ userId }) => userId))
  }, [data, loadLatest])

  const search = query.trim().toLowerCase()
  const matches = (person: { displayName: string; username: string }) =>
    `${person.displayName} ${person.username}`.toLowerCase().includes(search)
  const lastMessageAt = (friend: Friend) =>
    Date.parse(latest[friend.userId]?.createdAt ?? "") || 0

  const incoming = data?.incoming.filter(matches) ?? []
  const outgoing = data?.outgoing.filter(matches) ?? []
  const friends = (data?.friends.filter(matches) ?? []).sort(
    (a, b) => lastMessageAt(b) - lastMessageAt(a)
  )

  return (
    <>
      <div className="flex shrink-0 flex-col gap-3 border-b p-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Friends</h1>
          <Button
            nativeButton={false}
            render={
              <Link href="/dashboard/discover?view=people">
                <UserPlusIcon /> Find people
              </Link>
            }
          />
        </div>
        <div className="relative">
          <MagnifyingGlassIcon
            aria-hidden
            className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            name="friend-search"
            type="search"
            aria-label="Search your friends"
            placeholder="Search your friends"
            maxLength={100}
            className="h-9 pl-8"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto py-3">
        {error && (
          <div role="alert" className="flex flex-col gap-2 px-4 text-sm">
            <p>{error}</p>
            <Button variant="outline" className="w-fit" onClick={onRetry}>
              Retry
            </Button>
          </div>
        )}
        {!data && !error && (
          <p role="status" className="px-4 text-sm text-muted-foreground">
            Loading your friends…
          </p>
        )}

        <Requests title="Friend requests" requests={incoming} />
        <Requests title="Sent requests" requests={outgoing} />

        {data && (
          <section aria-label="Your friends">
            {(incoming.length > 0 || outgoing.length > 0) && (
              <SectionTitle>Your friends</SectionTitle>
            )}
            {friends.length === 0 ? (
              <p className="px-4 text-sm text-muted-foreground">
                {data.friends.length === 0
                  ? "No friends yet. Find people who teach what you want to learn."
                  : "No friends match your search."}
              </p>
            ) : (
              <ul>
                {friends.map((friend) => (
                  <FriendRow
                    key={friend.userId}
                    friend={friend}
                    isOpen={friend.userId === openId}
                  />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="px-4 pb-1 text-xs font-medium text-muted-foreground">
      {children}
    </h2>
  )
}

function Requests({
  title,
  requests,
}: {
  title: string
  requests: FriendRequest[]
}) {
  if (requests.length === 0) return null
  return (
    <section aria-label={title}>
      <SectionTitle>
        {title} ({requests.length})
      </SectionTitle>
      <ul>
        {requests.map((person) => (
          <li key={person.requestId} className="flex gap-3 px-4 py-2">
            <UserAvatar
              size="lg"
              userId={person.userId}
              avatarUrl={person.avatarUrl}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
              <Link
                href={`/dashboard/people/${encodeURIComponent(person.userId)}`}
                className="grid min-w-0 underline-offset-4 hover:underline"
              >
                <span className="truncate font-medium">
                  {person.displayName}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  @{person.username}
                </span>
              </Link>
              <FriendButton
                userId={person.userId}
                name={person.displayName}
                manage
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function FriendRow({ friend, isOpen }: { friend: Friend; isOpen: boolean }) {
  const { latest, unread } = useDirectMessages()
  const message = latest[friend.userId]
  const unreadCount = unread[friend.userId] ?? 0

  return (
    <li>
      <Link
        href={`/dashboard/friends?with=${encodeURIComponent(friend.userId)}`}
        aria-current={isOpen ? "true" : undefined}
        className={cn(
          "flex items-center gap-3 border-l-2 border-transparent px-4 py-2.5 outline-none hover:bg-muted/50 focus-visible:bg-muted/50",
          isOpen && "border-primary bg-muted"
        )}
      >
        <UserAvatar
          size="lg"
          userId={friend.userId}
          avatarUrl={friend.avatarUrl}
          online={friend.online}
        />
        <span className="grid min-w-0 flex-1 gap-0.5 text-sm">
          <span className="flex items-baseline justify-between gap-2">
            <span
              className={cn(
                "truncate",
                unreadCount > 0 ? "font-semibold" : "font-medium"
              )}
            >
              {friend.displayName}
              {friend.online && <span className="sr-only"> (online)</span>}
            </span>
            {message && (
              <time
                dateTime={message.createdAt}
                className="shrink-0 text-xs text-muted-foreground"
              >
                {isToday(message.createdAt)
                  ? formatTime(message.createdAt)
                  : formatDay(message.createdAt)}
              </time>
            )}
          </span>
          <span className="flex items-center justify-between gap-2 text-xs">
            <span
              className={cn(
                "truncate",
                unreadCount > 0
                  ? "font-medium text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {message
                ? `${message.senderId === friend.userId ? "" : "You: "}${message.content}`
                : `@${friend.username}`}
            </span>
            {unreadCount > 0 && (
              <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                {unreadCount > 99 ? "99+" : unreadCount}
                <span className="sr-only"> unread</span>
              </span>
            )}
          </span>
        </span>
      </Link>
    </li>
  )
}
