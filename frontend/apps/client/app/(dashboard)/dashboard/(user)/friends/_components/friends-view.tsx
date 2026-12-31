"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { useAuth } from "@/components/auth-provider"
import type { Friend } from "@/lib/friends-api"

import { useDirectMessages } from "../../../../_shared/components/direct-messages-provider"
import { FriendButton } from "../../../../_shared/components/friend-button"
import { useFriends } from "../../../../_shared/components/friends-provider"
import { FriendChat } from "./friend-chat"
import { FriendsList } from "./friends-list"

export function FriendsView() {
  const { currentUser } = useAuth()
  const { data, error, reload, relationWith } = useFriends()
  const { send } = useDirectMessages()
  const openId = useSearchParams().get("with")
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [sendErrors, setSendErrors] = useState<Record<string, string>>({})
  const [sendingTo, setSendingTo] = useState<string | null>(null)
  const isSending = useRef(false)

  useEffect(() => {
    void reload()
  }, [reload])

  const friend = data?.friends.find(({ userId }) => userId === openId)
  const [lastFriend, setLastFriend] = useState<Friend | null>(null)
  if (friend && friend !== lastFriend) setLastFriend(friend)
  const formerFriend =
    !friend && data && lastFriend?.userId === openId ? lastFriend : null
  const chatWith = friend ?? formerFriend

  function setDraft(friendId: string, text: string) {
    setDrafts((current) => ({ ...current, [friendId]: text }))
  }

  async function sendDraft(friendId: string) {
    const draft = drafts[friendId] ?? ""
    const content = draft.trim()
    if (!content || isSending.current) return
    if (!data?.friends.some(({ userId }) => userId === friendId)) return

    isSending.current = true
    setSendingTo(friendId)
    setSendErrors((current) => ({ ...current, [friendId]: "" }))
    try {
      await send(friendId, content)
      setDrafts((current) =>
        current[friendId] === draft ? { ...current, [friendId]: "" } : current
      )
    } catch (sendError) {
      setSendErrors((current) => ({
        ...current,
        [friendId]:
          sendError instanceof Error
            ? sendError.message
            : "The message was not sent. Try again.",
      }))
    } finally {
      isSending.current = false
      setSendingTo(null)
    }
  }

  return (
    <div className="flex h-[calc(100svh-5rem)] min-h-96 min-w-0 flex-none overflow-hidden rounded-xl border bg-card">
      <div
        className={cn(
          "min-h-0 w-full flex-col md:flex md:w-80 md:shrink-0 md:border-r",
          openId ? "hidden" : "flex"
        )}
      >
        <FriendsList
          data={data}
          error={error}
          onRetry={() => void reload()}
          openId={openId}
        />
      </div>

      <div
        className={cn(
          "min-h-0 min-w-0 flex-1 flex-col md:flex",
          openId ? "flex" : "hidden"
        )}
      >
        {chatWith && currentUser ? (
          <FriendChat
            key={chatWith.userId}
            friend={chatWith}
            canMessage={!!friend}
            myId={currentUser.id}
            draft={drafts[chatWith.userId] ?? ""}
            onDraftChange={(text) => setDraft(chatWith.userId, text)}
            onSend={() => void sendDraft(chatWith.userId)}
            isSending={sendingTo === chatWith.userId}
            isSendBlocked={sendingTo !== null}
            sendError={sendErrors[chatWith.userId]}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
            {!openId ? (
              <p>
                {data?.friends.length === 0
                  ? "Once you have a friend here, you can chat with them."
                  : "Pick a friend to open your chat."}
              </p>
            ) : !data ? (
              <p role="status">{error ?? "Loading your chat…"}</p>
            ) : (
              <>
                <p>You can only chat with friends.</p>
                {relationWith(openId)?.status !== "self" && (
                  <FriendButton userId={openId} name="this member" />
                )}
                <Button
                  variant="link"
                  nativeButton={false}
                  render={<Link href="/dashboard/friends">All friends</Link>}
                />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
