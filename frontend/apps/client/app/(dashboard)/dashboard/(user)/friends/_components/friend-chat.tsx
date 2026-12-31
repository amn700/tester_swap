"use client"

import { Fragment, useEffect, useLayoutEffect, useRef } from "react"
import Link from "next/link"
import {
  CaretLeftIcon,
  LockSimpleIcon,
  PaperPlaneTiltIcon,
} from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { UserAvatar } from "@/components/user-avatar"
import { MAX_MESSAGE_LENGTH } from "@/lib/direct-message-api"
import type { Friend } from "@/lib/friends-api"
import { friendPresence, PRESENCE_LABELS } from "@/lib/presence"

import { useDirectMessages } from "../../../../_shared/components/direct-messages-provider"
import { FriendButton } from "../../../../_shared/components/friend-button"
import { formatDay, formatTime } from "./message-time"

const NEAR_END = 120

const SHOW_COUNT_FROM = MAX_MESSAGE_LENGTH - 200

export function FriendChat({
  friend,
  canMessage,
  myId,
  draft,
  onDraftChange,
  onSend,
  isSending,
  isSendBlocked,
  sendError,
}: {
  friend: Friend
  canMessage: boolean
  myId: string
  draft: string
  onDraftChange: (text: string) => void
  onSend: () => void
  isSending: boolean
  isSendBlocked: boolean
  sendError?: string
}) {
  const { threads, loadThread, setOpenFriend } = useDirectMessages()
  const thread = threads[friend.userId]
  const messages = thread?.messages
  const logRef = useRef<HTMLDivElement>(null)
  const scroll = useRef({ isAtEnd: true, height: 0, firstId: "" })

  useEffect(() => {
    setOpenFriend(friend.userId)
    return () => setOpenFriend(null)
  }, [friend.userId, setOpenFriend])

  useEffect(() => {
    if (canMessage) void loadThread(friend.userId)
  }, [canMessage, friend.userId, loadThread])

  useLayoutEffect(() => {
    const log = logRef.current
    const first = messages?.[0]
    const last = messages?.at(-1)
    if (!log || !first) return

    const before = scroll.current
    if (before.firstId && before.firstId !== first.id) {
      log.scrollTop += log.scrollHeight - before.height
    } else if (before.isAtEnd || last?.senderId === myId) {
      log.scrollTop = log.scrollHeight
    }
    scroll.current = {
      isAtEnd: isNearEnd(log),
      height: log.scrollHeight,
      firstId: first.id,
    }
  }, [messages, myId])

  const name = friend.displayName
  const isLocked = !canMessage || !!thread?.locked

  return (
    <section
      aria-label={`Chat with ${name}`}
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3">
        <Button
          variant="ghost"
          size="icon"
          className="-ml-2 md:hidden"
          nativeButton={false}
          render={
            <Link href="/dashboard/friends" aria-label="Back to friends">
              <CaretLeftIcon />
            </Link>
          }
        />
        <Link
          href={`/dashboard/people/${encodeURIComponent(friend.userId)}`}
          className="group/person flex min-w-0 flex-1 items-center gap-3 rounded-md"
        >
          <UserAvatar
            size="lg"
            userId={friend.userId}
            avatarUrl={friend.avatarUrl}
            online={!isLocked && friend.online}
          />
          <span className="grid min-w-0 text-sm">
            <span className="truncate font-semibold underline-offset-4 group-hover/person:underline">
              {name}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {isLocked
                ? "Not friends"
                : PRESENCE_LABELS[friendPresence(friend)]}
            </span>
          </span>
        </Link>
        <FriendButton userId={friend.userId} name={name} manage={!isLocked} />
      </header>

      <div
        ref={logRef}
        role="log"
        aria-label="Messages"
        tabIndex={0}
        className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto p-4 outline-none [overflow-anchor:none] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        onScroll={(event) => {
          scroll.current.isAtEnd = isNearEnd(event.currentTarget)
        }}
      >
        {thread?.hasOlder && !isLocked && (
          <Button
            variant="outline"
            className="shrink-0 self-center"
            onClick={() => void loadThread(friend.userId, true)}
          >
            Load older messages
          </Button>
        )}
        {thread?.error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-center gap-3 text-sm"
          >
            <p>{thread.error}</p>
            <Button
              variant="outline"
              onClick={() => void loadThread(friend.userId)}
            >
              Retry
            </Button>
          </div>
        )}
        {!messages && !thread?.error && !isLocked && (
          <p
            role="status"
            className="m-auto text-center text-sm text-muted-foreground"
          >
            Loading messages…
          </p>
        )}
        {isLocked && !messages?.length && (
          <p className="m-auto max-w-sm text-center text-sm text-muted-foreground">
            Your past messages with {name} are kept, but they can’t be shown
            while you aren’t friends.
          </p>
        )}
        {!isLocked && messages?.length === 0 && (
          <p className="m-auto text-center text-sm text-muted-foreground">
            No messages yet. Say hello to {name}!
          </p>
        )}
        {messages?.map((message, index) => {
          const isMine = message.senderId === myId
          const day = formatDay(message.createdAt)
          const previous = messages[index - 1]
          const startsDay = !previous || formatDay(previous.createdAt) !== day
          return (
            <Fragment key={message.id}>
              {startsDay && (
                <p className="self-center pt-2 text-xs text-muted-foreground">
                  {day}
                </p>
              )}
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm sm:max-w-[70%]",
                  isMine
                    ? "self-end rounded-br-md bg-primary text-primary-foreground"
                    : "self-start rounded-bl-md bg-muted"
                )}
              >
                <p className="wrap-anywhere whitespace-pre-wrap">
                  <span className="sr-only">{isMine ? "You" : name}: </span>
                  {message.content}
                </p>
                <time
                  dateTime={message.createdAt}
                  className="block text-right text-[10px] opacity-70"
                >
                  {formatTime(message.createdAt)}
                </time>
              </div>
            </Fragment>
          )
        })}
      </div>

      <form
        className="flex shrink-0 flex-col gap-2 border-t p-3"
        aria-describedby={isLocked ? "chat-locked-reason" : undefined}
        onSubmit={(event) => {
          event.preventDefault()
          if (!isLocked) onSend()
        }}
      >
        {isLocked && (
          <div
            id="chat-locked-reason"
            role="status"
            className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground"
          >
            <LockSimpleIcon className="mt-0.5 size-4 shrink-0" />
            <p>
              You and {name} are no longer friends, so neither of you can send
              new messages. Become friends again to keep chatting; your history
              is kept.
            </p>
          </div>
        )}
        {sendError && !isLocked && (
          <p role="alert" className="text-sm text-destructive">
            {sendError}
          </p>
        )}
        <div className="flex min-w-0 items-end gap-2">
          <textarea
            name="message"
            rows={1}
            aria-label={`Message ${name}`}
            aria-describedby={
              draft.length >= SHOW_COUNT_FROM ? "chat-length" : undefined
            }
            placeholder={
              isLocked ? "Messaging is unavailable" : "Write a message"
            }
            maxLength={MAX_MESSAGE_LENGTH}
            disabled={isLocked}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault()
                if (!isLocked) onSend()
              }
            }}
            className="field-sizing-content max-h-32 min-h-10 min-w-0 flex-1 resize-none rounded-md border border-input bg-input/30 px-3 py-2 text-base wrap-anywhere outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
          />
          <Button
            type="submit"
            className="h-10"
            disabled={isLocked || !draft.trim() || isSendBlocked}
          >
            <PaperPlaneTiltIcon />
            {isSending ? "Sending…" : "Send"}
          </Button>
        </div>
        {draft.length >= SHOW_COUNT_FROM && !isLocked && (
          <p
            id="chat-length"
            aria-live="polite"
            className={cn(
              "text-right text-xs",
              draft.length >= MAX_MESSAGE_LENGTH
                ? "text-destructive"
                : "text-muted-foreground"
            )}
          >
            {draft.length >= MAX_MESSAGE_LENGTH
              ? `${MAX_MESSAGE_LENGTH} characters is the limit for one message.`
              : `${MAX_MESSAGE_LENGTH - draft.length} characters left`}
          </p>
        )}
      </form>
    </section>
  )
}

function isNearEnd(log: HTMLElement) {
  return log.scrollHeight - log.scrollTop - log.clientHeight < NEAR_END
}
