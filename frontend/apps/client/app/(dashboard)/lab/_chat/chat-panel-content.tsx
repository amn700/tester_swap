"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import { PaperPlaneRightIcon, XIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { SheetTitle } from "@workspace/ui/components/sheet"
import type { SessionChatMessage } from "@/lib/session-chat-api"
import { MessageList } from "./message-list"

export function ChatPanelContent({
  messages,
  currentUserId,
  partnerName,
  draft,
  onDraftChange,
  onSend,
  onClose,
  hasOlder,
  isLoadingOlder,
  onLoadOlder,
  isLoading,
  isSending,
  isConnected,
  error,
  isSheet = false,
}: {
  messages: SessionChatMessage[]
  currentUserId: string | null
  partnerName: string
  draft: string
  onDraftChange: (value: string) => void
  onSend: () => void
  onClose: () => void
  hasOlder: boolean
  isLoadingOlder: boolean
  onLoadOlder: () => void
  isLoading: boolean
  isSending: boolean
  isConnected: boolean
  error: string | null
  isSheet?: boolean
}) {
  const bottomRef = useRef<HTMLDivElement>(null)

  const scrollAnchorRef = useRef<{
    firstId: string
    fromBottom: number
  } | null>(null)
  const firstMessageId = messages[0]?.id
  const lastMessageId = messages.at(-1)?.id

  const getViewport = () =>
    bottomRef.current?.closest<HTMLElement>(
      '[data-slot="scroll-area-viewport"]'
    )

  useEffect(() => {
    const viewport = getViewport()
    viewport?.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" })
  }, [lastMessageId])

  useLayoutEffect(() => {
    const anchor = scrollAnchorRef.current
    const viewport = getViewport()
    if (!anchor || !viewport || anchor.firstId === firstMessageId) return
    scrollAnchorRef.current = null
    viewport.scrollTop = viewport.scrollHeight - anchor.fromBottom
  }, [firstMessageId])

  const loadOlder = () => {
    const viewport = getViewport()
    if (viewport && firstMessageId) {
      scrollAnchorRef.current = {
        firstId: firstMessageId,
        fromBottom: viewport.scrollHeight - viewport.scrollTop,
      }
    }
    onLoadOlder()
  }

  return (
    <section
      id="lab-session-chat"
      className="flex h-full min-h-0 flex-col bg-muted/30"
    >
      <header className="flex h-16 shrink-0 items-center justify-between border-b bg-background/60 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0">
            {isSheet ? (
              <SheetTitle className="text-sm font-semibold">Chat</SheetTitle>
            ) : (
              <h2 className="text-sm font-semibold">Chat</h2>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Close chat"
          onClick={onClose}
        >
          <XIcon className="size-4" />
        </Button>
      </header>

      <div
        data-slot="scroll-area-viewport"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto px-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <div
          role="log"
          aria-label="Session messages"
          aria-live="polite"
          className="flex flex-col py-5"
        >
          {messages.length === 0 && (
            <p className="text-center text-sm text-muted-foreground">
              {isLoading ? "Loading messages…" : "No messages yet."}
            </p>
          )}

          {hasOlder && (
            <Button
              variant="ghost"
              size="sm"
              className="self-center"
              disabled={isLoadingOlder}
              onClick={loadOlder}
            >
              {isLoadingOlder ? "Loading…" : "Load older messages"}
            </Button>
          )}

          <MessageList
            messages={messages}
            currentUserId={currentUserId}
            partnerName={partnerName}
          />
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="shrink-0 border-t bg-background/60 p-3">
        <form
          className="flex items-center gap-2 rounded-xl border bg-muted/20 p-1.5 pl-3 focus-within:border-ring focus-within:ring-1 focus-within:ring-ring/40"
          onSubmit={(event) => {
            event.preventDefault()
            onSend()
          }}
        >
          <Input
            name="message"
            value={draft}
            onChange={(event) => onDraftChange(event.currentTarget.value)}
            placeholder="Type a message..."
            aria-label="Message"
            maxLength={2000}
            disabled={isSending}
            className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent"
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Send message"
            disabled={!draft.trim() || isSending || !isConnected}
            className="size-9 rounded-lg"
          >
            <PaperPlaneRightIcon className="size-4" weight="fill" />
          </Button>
        </form>
        {error && (
          <p role="alert" className="mt-2 text-center text-xs text-destructive">
            {error}
          </p>
        )}
        <p
          role="status"
          className="mt-2 text-center text-[10px] text-muted-foreground"
        >
          {!isConnected
            ? "Reconnecting to session chat…"
            : isSending
              ? "Sending message…"
              : "Messages are shared with your session partner."}
        </p>
      </div>
    </section>
  )
}
