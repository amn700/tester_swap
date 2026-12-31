"use client"

import { useState } from "react"
import {
  CheckIcon,
  ClockIcon,
  UserPlusIcon,
  XIcon,
} from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"

import { useAuth } from "@/components/auth-provider"

import { useFriends } from "./friends-provider"

export function FriendButton({
  userId,
  name,
  manage = false,
}: {
  userId: string
  name: string
  manage?: boolean
}) {
  const { isLoading } = useAuth()
  const friends = useFriends()
  const [pending, setPending] = useState<"accept" | "decline" | null>(null)
  const [confirmsRemoval, setConfirmsRemoval] = useState(false)
  const relation = friends.relationWith(userId)
  const isBusy =
    friends.isBusy(userId) ||
    (relation !== null &&
      "requestId" in relation &&
      friends.isBusy(relation.requestId))

  async function run(
    action: () => Promise<boolean>,
    which: "accept" | "decline" | null = null
  ) {
    setPending(which)
    try {
      await action()
    } finally {
      setPending(null)
      setConfirmsRemoval(false)
    }
  }

  if (isLoading || relation?.status === "self") return null

  if (!relation) {
    return friends.error ? (
      <Button variant="outline" onClick={() => void friends.reload()}>
        Retry loading friends
      </Button>
    ) : (
      <Button variant="outline" disabled>
        <UserPlusIcon /> Add friend
      </Button>
    )
  }

  switch (relation.status) {
    case "none":
      return (
        <Button
          variant="outline"
          disabled={isBusy}
          aria-label={`Add ${name} as a friend`}
          onClick={() => void run(() => friends.sendRequest(userId, name))}
        >
          <UserPlusIcon /> {isBusy ? "Sending…" : "Add friend"}
        </Button>
      )
    case "incoming":
      return (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={isBusy}
            aria-label={`Accept ${name}’s friend request`}
            onClick={() =>
              void run(
                () => friends.acceptRequest(relation.requestId, name),
                "accept"
              )
            }
          >
            <CheckIcon /> {pending === "accept" ? "Accepting…" : "Accept"}
          </Button>
          <Button
            variant="outline"
            disabled={isBusy}
            aria-label={`Decline ${name}’s friend request`}
            onClick={() =>
              void run(
                () => friends.declineRequest(relation.requestId, name),
                "decline"
              )
            }
          >
            <XIcon /> {pending === "decline" ? "Declining…" : "Decline"}
          </Button>
        </div>
      )
    case "outgoing":
      return (
        <div className="flex items-center gap-2">
          <FriendStatus icon={<ClockIcon className="size-4" />}>
            Request sent
          </FriendStatus>
          {manage && (
            <Button
              variant="outline"
              disabled={isBusy}
              aria-label={`Cancel your friend request to ${name}`}
              onClick={() =>
                void run(() => friends.cancelRequest(relation.requestId, name))
              }
            >
              Cancel
            </Button>
          )}
        </div>
      )
    case "friends":
      return (
        <div className="flex flex-wrap items-center gap-2">
          <FriendStatus
            icon={<CheckIcon className="size-4 text-primary" weight="bold" />}
          >
            Friends
          </FriendStatus>
          {manage &&
            (confirmsRemoval ? (
              <>
                <Button
                  variant="destructive"
                  disabled={isBusy}
                  aria-label={`Confirm removing ${name} from your friends`}
                  onClick={() => void run(() => friends.unfriend(userId, name))}
                >
                  Remove friend?
                </Button>
                <Button
                  variant="ghost"
                  disabled={isBusy}
                  onClick={() => setConfirmsRemoval(false)}
                >
                  Keep
                </Button>
              </>
            ) : (
              <Button
                variant="ghost"
                aria-label={`Remove ${name} from your friends`}
                onClick={() => setConfirmsRemoval(true)}
              >
                Remove
              </Button>
            ))}
        </div>
      )
  }
}

function FriendStatus({
  icon,
  children,
}: {
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 text-xs font-medium text-muted-foreground">
      {icon}
      {children}
    </span>
  )
}
