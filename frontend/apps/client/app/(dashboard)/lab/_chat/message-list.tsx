"use client"

import { memo } from "react"
import type { SessionChatMessage } from "@/lib/session-chat-api"

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
})

export const MessageList = memo(function MessageList({
  messages,
  currentUserId,
  partnerName,
}: {
  messages: SessionChatMessage[]
  currentUserId: string | null
  partnerName: string
}) {
  return messages.map((message) => {
    const isOwn = message.senderId === currentUserId
    return (
      <div
        key={message.id}
        className={`mt-3 flex ${isOwn ? "justify-end" : "justify-start"}`}
      >
        <div
          className={`flex max-w-[82%] flex-col ${isOwn ? "items-end" : "items-start"}`}
        >
          {!isOwn && (
            <span className="mb-1 max-w-full truncate px-1 text-[10px] text-muted-foreground">
              {partnerName}
            </span>
          )}
          <p
            className={`rounded-2xl px-3 py-2 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap ${
              isOwn
                ? "rounded-br-md bg-primary text-primary-foreground"
                : "rounded-bl-md border bg-background"
            }`}
          >
            {message.content}
          </p>
          <time
            dateTime={message.createdAt}
            className="mt-1 px-1 text-[10px] text-muted-foreground"
          >
            {timeFormat.format(new Date(message.createdAt))}
          </time>
        </div>
      </div>
    )
  })
})
