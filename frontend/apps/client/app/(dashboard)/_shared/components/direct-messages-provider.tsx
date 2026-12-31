"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import {
  getDirectMessages,
  getUnreadCounts,
  markConversationRead,
  type DirectMessage,
} from "@/lib/direct-message-api"

import { useFriends } from "./friends-provider"
import { useRealtime } from "./realtime-provider"

const PAGE_SIZE = 30
const SEND_TIMEOUT = 10_000

export type Thread = {
  messages: DirectMessage[] | null
  hasOlder: boolean
  error: string | null
  locked: boolean
}

type DirectMessagesContextValue = {
  latest: Record<string, DirectMessage | null>
  unread: Record<string, number>
  threads: Record<string, Thread>
  loadLatest: (friendIds: string[]) => void
  loadThread: (friendId: string, older?: boolean) => Promise<void>
  setOpenFriend: (friendId: string | null) => void
  send: (friendId: string, content: string) => Promise<void>
}

const DirectMessagesContext = createContext<DirectMessagesContextValue | null>(
  null
)

const SEND_ERRORS: Record<string, string> = {
  FRIEND_NOT_FOUND: "You can only message your friends.",
  VALIDATION_FAILED: "Messages must be 1 to 2000 characters long.",
}

function mergeMessages(a: DirectMessage[], b: DirectMessage[]) {
  const byId = new Map([...a, ...b].map((message) => [message.id, message]))
  return [...byId.values()].sort(
    (first, second) =>
      Date.parse(first.createdAt) - Date.parse(second.createdAt)
  )
}

export function DirectMessagesProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { accessToken, currentUser } = useAuth()
  const userId = currentUser?.id ?? null
  const { data: friendsData, reload: reloadFriends } = useFriends()
  const { connectionCount, subscribe, publish } = useRealtime()
  const [latest, setLatest] = useState<DirectMessagesContextValue["latest"]>({})
  const [unread, setUnread] = useState<Record<string, number>>({})
  const [threads, setThreads] = useState<Record<string, Thread>>({})
  const tokenRef = useRef(accessToken)
  const threadsRef = useRef(threads)
  const openFriend = useRef<string | null>(null)
  const friendIds = useRef<Set<string> | null>(null)
  const latestRequested = useRef(new Set<string>())
  const latestUnreadLoad = useRef(0)
  const session = useRef(0)
  const pendingSend = useRef<{
    friendId: string
    content: string
    finish: (error?: string) => void
  } | null>(null)

  useEffect(() => {
    tokenRef.current = accessToken
    threadsRef.current = threads
    friendIds.current = friendsData
      ? new Set(friendsData.friends.map((friend) => friend.userId))
      : null
  }, [accessToken, threads, friendsData])

  const clearUnread = useCallback((friendId: string) => {
    setUnread((current) => {
      if (!current[friendId]) return current
      const next = { ...current }
      delete next[friendId]
      return next
    })
  }, [])

  const isReading = useCallback(
    (friendId: string) => openFriend.current === friendId && !document.hidden,
    []
  )

  const markRead = useCallback(
    (friendId: string) => {
      clearUnread(friendId)
      const token = tokenRef.current
      const isFriend = friendIds.current?.has(friendId) ?? true
      if (!token || !isFriend) return
      markConversationRead(friendId, token).catch(() => undefined)
    },
    [clearUnread]
  )

  const loadUnread = useCallback(async () => {
    const token = tokenRef.current
    if (!token) return
    const requestedIn = session.current
    const load = ++latestUnreadLoad.current
    try {
      const counts = await getUnreadCounts(token)
      if (
        requestedIn !== session.current ||
        load !== latestUnreadLoad.current
      ) {
        return
      }
      const next: Record<string, number> = {}
      let reading: string | null = null
      for (const { userId: friendId, count } of counts) {
        if (count <= 0) continue
        if (isReading(friendId)) reading = friendId
        else next[friendId] = count
      }
      setUnread(next)
      if (reading) markConversationRead(reading, token).catch(() => undefined)
    } catch {}
  }, [isReading])

  const loadThread = useCallback(
    async (friendId: string, older = false) => {
      const token = tokenRef.current
      if (!token) return
      const requestedIn = session.current
      const known = threadsRef.current[friendId]?.messages ?? []
      const page = older ? Math.floor(known.length / PAGE_SIZE) : 0

      try {
        const result = await getDirectMessages(friendId, page, PAGE_SIZE, token)
        if (requestedIn !== session.current) return
        setThreads((current) => {
          const before = current[friendId]?.messages ?? []
          const overlaps = result.content.some(({ id }) =>
            before.some((message) => message.id === id)
          )
          const isGap = !older && before.length >= PAGE_SIZE && !overlaps
          const messages = mergeMessages(isGap ? [] : before, result.content)
          return {
            ...current,
            [friendId]: {
              messages,
              hasOlder: result.page.totalElements > messages.length,
              error: null,
              locked: false,
            },
          }
        })
        if (!older) {
          const newest = result.content[0] ?? null
          latestRequested.current.add(friendId)
          setLatest((current) => ({ ...current, [friendId]: newest }))
        }
      } catch (loadError) {
        if (requestedIn !== session.current) return
        const locked =
          loadError instanceof ApiError && loadError.code === "FRIEND_NOT_FOUND"
        setThreads((current) => ({
          ...current,
          [friendId]: {
            messages: current[friendId]?.messages ?? null,
            hasOlder: locked ? false : (current[friendId]?.hasOlder ?? false),
            error: locked ? null : "Could not load the messages.",
            locked,
          },
        }))
        if (locked) void reloadFriends()
      }
    },
    [reloadFriends]
  )

  const loadLatest = useCallback((friendIds: string[]) => {
    const token = tokenRef.current
    if (!token) return
    const requestedIn = session.current
    for (const friendId of friendIds) {
      if (latestRequested.current.has(friendId)) continue
      latestRequested.current.add(friendId)
      getDirectMessages(friendId, 0, 1, token)
        .then(({ content }) => {
          if (requestedIn !== session.current) return
          const newest = content[0] ?? null
          setLatest((current) => {
            const shown = current[friendId]
            const isOlder =
              shown &&
              (!newest ||
                Date.parse(newest.createdAt) < Date.parse(shown.createdAt))
            return isOlder ? current : { ...current, [friendId]: newest }
          })
        })
        .catch(() => latestRequested.current.delete(friendId))
    }
  }, [])

  useEffect(() => {
    if (!userId) return

    const stopMessages = subscribe("/user/queue/dm", (body) => {
      const message = body as DirectMessage
      const isMine = message.senderId === userId
      const friendId = isMine ? message.recipientId : message.senderId

      setLatest((current) => ({ ...current, [friendId]: message }))
      setThreads((current) => {
        const thread = current[friendId]
        if (!thread?.messages) return current
        return {
          ...current,
          [friendId]: {
            ...thread,
            messages: mergeMessages(thread.messages, [message]),
          },
        }
      })
      if (!isMine) {
        if (isReading(friendId)) {
          markRead(friendId)
        } else {
          setUnread((current) => ({
            ...current,
            [friendId]: (current[friendId] ?? 0) + 1,
          }))
        }
      }

      const pending = pendingSend.current
      if (
        isMine &&
        pending?.friendId === friendId &&
        pending.content === message.content
      ) {
        pending.finish()
      }
    })
    const stopRead = subscribe("/user/queue/dm-read", (body) => {
      const { userId: friendId } = body as { userId: string }
      clearUnread(friendId)
    })
    const stopErrors = subscribe("/user/queue/errors", (body) => {
      const { code } = body as { code: string }
      const pending = pendingSend.current
      if (!pending) return
      pending.finish(
        SEND_ERRORS[code] ?? `The message was not sent (${code}). Try again.`
      )
      if (code === "FRIEND_NOT_FOUND") void reloadFriends()
    })
    const onVisible = () => {
      if (!document.hidden && openFriend.current) markRead(openFriend.current)
    }
    document.addEventListener("visibilitychange", onVisible)

    return () => {
      stopMessages()
      stopRead()
      stopErrors()
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [userId, subscribe, reloadFriends, markRead, clearUnread, isReading])

  const friendKey = friendsData
    ? friendsData.friends
        .map((friend) => friend.userId)
        .sort()
        .join(",")
    : null
  useEffect(() => {
    if (userId) void loadUnread()
  }, [userId, connectionCount, friendKey, loadUnread])

  useEffect(
    () => () => {
      session.current++
      latestRequested.current.clear()
      pendingSend.current?.finish("You were signed out.")
      setLatest({})
      setUnread({})
      setThreads({})
    },
    [userId]
  )

  useEffect(() => {
    if (connectionCount === 0) return
    const isFriend = (id: string) => friendIds.current?.has(id) ?? true
    const requested = [...latestRequested.current].filter(isFriend)
    const loadedThreads = Object.keys(threadsRef.current).filter(isFriend)
    latestRequested.current.clear()
    for (const friendId of loadedThreads) void loadThread(friendId)
    loadLatest(requested.filter((id) => !loadedThreads.includes(id)))
  }, [connectionCount, loadLatest, loadThread])

  const setOpenFriend = useCallback(
    (friendId: string | null) => {
      openFriend.current = friendId
      if (friendId) markRead(friendId)
    },
    [markRead]
  )

  const send = useCallback(
    (friendId: string, content: string) =>
      new Promise<void>((resolve, reject) => {
        if (pendingSend.current) {
          reject(new Error("Your last message is still being sent."))
          return
        }
        const timer = setTimeout(
          () =>
            pendingSend.current?.finish(
              "The server didn’t confirm this message. Check the chat before you send it again."
            ),
          SEND_TIMEOUT
        )
        pendingSend.current = {
          friendId,
          content,
          finish: (error) => {
            clearTimeout(timer)
            pendingSend.current = null
            if (error) reject(new Error(error))
            else resolve()
          },
        }
        if (!publish("/app/dm.send", { recipientId: friendId, content })) {
          pendingSend.current.finish(
            "You’re not connected right now. Try again in a few seconds."
          )
        }
      }),
    [publish]
  )

  const value = useMemo(
    () => ({
      latest,
      unread,
      threads,
      loadLatest,
      loadThread,
      setOpenFriend,
      send,
    }),
    [latest, unread, threads, loadLatest, loadThread, setOpenFriend, send]
  )

  return (
    <DirectMessagesContext.Provider value={value}>
      {children}
    </DirectMessagesContext.Provider>
  )
}

export function useDirectMessages() {
  const context = useContext(DirectMessagesContext)
  if (!context) {
    throw new Error(
      "useDirectMessages must be used within DirectMessagesProvider."
    )
  }
  return context
}
