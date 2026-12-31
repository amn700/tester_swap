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
import { toast } from "@workspace/ui/components/sonner"

import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import {
  acceptFriendRequest,
  deleteFriendRequest,
  getFriends,
  getIncomingRequests,
  getOutgoingRequests,
  removeFriend,
  sendFriendRequest,
  type Friend,
  type FriendRequest,
} from "@/lib/friends-api"

import { useNotificationEvent } from "./notifications-provider"
import { useRealtime } from "./realtime-provider"

type FriendsData = {
  friends: Friend[]
  incoming: FriendRequest[]
  outgoing: FriendRequest[]
}

export type Relation =
  | { status: "self" | "none" | "friends" }
  | { status: "incoming" | "outgoing"; requestId: string }

type FriendsContextValue = {
  data: FriendsData | null
  error: string | null
  reload: () => Promise<void>
  relationWith: (userId: string) => Relation | null
  isBusy: (key: string) => boolean
  sendRequest: (userId: string, name: string) => Promise<boolean>
  acceptRequest: (requestId: string, name: string) => Promise<boolean>
  declineRequest: (requestId: string, name: string) => Promise<boolean>
  cancelRequest: (requestId: string, name: string) => Promise<boolean>
  unfriend: (userId: string, name: string) => Promise<boolean>
}

const FriendsContext = createContext<FriendsContextValue | null>(null)

const FRIEND_TYPES = ["FRIEND_REQUESTED", "FRIEND_ACCEPTED"] as const

type FriendChange =
  | { type: "REMOVED"; userId: string }
  | {
      type: "REQUEST_CANCELLED" | "REQUEST_DECLINED"
      userId: string
      requestId?: string
    }

function applyChange(current: FriendsData, change: FriendChange) {
  const { userId } = change
  switch (change.type) {
    case "REMOVED":
      return {
        ...current,
        friends: current.friends.filter((item) => item.userId !== userId),
      }
    case "REQUEST_CANCELLED":
    case "REQUEST_DECLINED": {
      const ended = (item: FriendRequest) =>
        change.requestId
          ? item.requestId === change.requestId
          : item.userId === userId
      return change.type === "REQUEST_CANCELLED"
        ? { ...current, incoming: current.incoming.filter((i) => !ended(i)) }
        : { ...current, outgoing: current.outgoing.filter((i) => !ended(i)) }
    }
    default:
      return null
  }
}

const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: "Your session expired. Sign in again.",
  SELF_REQUEST: "You can’t add yourself as a friend.",
  USER_NOT_FOUND: "This member no longer exists.",
  REQUEST_PENDING: "There is already a friend request between you two.",
  ALREADY_FRIENDS: "You are already friends.",
  REQUEST_NOT_FOUND: "This friend request is no longer available.",
  FRIEND_NOT_FOUND: "This member is no longer your friend.",
}

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    return ERROR_MESSAGES[error.code] ?? `The request failed (${error.code}).`
  }
  return "Could not reach the server. Try again."
}

export function FriendsProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, currentUser } = useAuth()
  const { connectionCount, subscribe } = useRealtime()
  const userId = currentUser?.id ?? null
  const [data, setData] = useState<FriendsData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const tokenRef = useRef(accessToken)
  const latestLoad = useRef(0)
  const inFlight = useRef(new Set<string>())
  const [busyKeys, setBusyKeys] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    tokenRef.current = accessToken
  }, [accessToken])

  const reload = useCallback(async () => {
    const token = tokenRef.current
    if (!token) return

    const load = ++latestLoad.current
    try {
      const [friends, incoming, outgoing] = await Promise.all([
        getFriends(token),
        getIncomingRequests(token),
        getOutgoingRequests(token),
      ])
      if (load !== latestLoad.current) return
      setData({ friends, incoming, outgoing })
      setError(null)
    } catch (loadError) {
      if (load === latestLoad.current) setError(describeError(loadError))
    }
  }, [])

  useEffect(() => {
    if (userId) void reload()
  }, [userId, connectionCount, reload])

  useNotificationEvent(FRIEND_TYPES, () => void reload())

  useEffect(() => {
    if (!userId) return
    return subscribe("/user/queue/presence", (body) => {
      const { userId: friendId, online } = body as {
        userId: string
        online: boolean
      }
      setData((current) => {
        const friend = current?.friends.find((item) => item.userId === friendId)
        if (!current || !friend || friend.online === online) return current
        return {
          ...current,
          friends: current.friends.map((item) =>
            item === friend ? { ...item, online } : item
          ),
        }
      })
    })
  }, [userId, subscribe])

  useEffect(() => {
    if (!userId) return
    return subscribe("/user/queue/friends", (body) => {
      const change = body as FriendChange
      const known =
        typeof change?.userId === "string" &&
        ["REMOVED", "REQUEST_CANCELLED", "REQUEST_DECLINED"].includes(
          change.type
        )
      if (!known) {
        void reload()
        return
      }
      latestLoad.current++
      setData((current) =>
        current ? (applyChange(current, change) ?? current) : current
      )
    })
  }, [userId, subscribe, reload])

  useEffect(
    () => () => {
      latestLoad.current++
      setData(null)
      setError(null)
    },
    [userId]
  )

  const value = useMemo<FriendsContextValue>(() => {
    function setBusy(keys: string[], busy: boolean) {
      for (const key of keys) {
        if (busy) inFlight.current.add(key)
        else inFlight.current.delete(key)
      }
      setBusyKeys(new Set(inFlight.current))
    }

    async function run(
      keys: string[],
      action: (token: string) => Promise<unknown>,
      success: string,
      applied?: (current: FriendsData) => FriendsData
    ) {
      const token = tokenRef.current
      if (!token) {
        toast.error(ERROR_MESSAGES.UNAUTHENTICATED)
        return false
      }
      if (keys.some((key) => inFlight.current.has(key))) return false
      setBusy(keys, true)
      let worked = true
      try {
        await action(token)
        if (applied) {
          latestLoad.current++
          setData((current) => (current ? applied(current) : current))
        }
        toast.success(success)
      } catch (actionError) {
        worked = false
        toast.error(describeError(actionError))
      }
      try {
        await reload()
      } finally {
        setBusy(keys, false)
      }
      return worked
    }

    const withoutRequest =
      (requestId: string) =>
      (current: FriendsData): FriendsData => ({
        ...current,
        incoming: current.incoming.filter(
          (item) => item.requestId !== requestId
        ),
        outgoing: current.outgoing.filter(
          (item) => item.requestId !== requestId
        ),
      })
    const requestKeys = (requestId: string) => {
      const request = [
        ...(data?.incoming ?? []),
        ...(data?.outgoing ?? []),
      ].find((item) => item.requestId === requestId)
      return request ? [requestId, request.userId] : [requestId]
    }

    return {
      data,
      error,
      reload,
      relationWith: (otherId) => {
        if (otherId === userId) return { status: "self" }
        if (!data) return null
        if (data.friends.some((friend) => friend.userId === otherId)) {
          return { status: "friends" }
        }
        const incoming = data.incoming.find((item) => item.userId === otherId)
        if (incoming) {
          return { status: "incoming", requestId: incoming.requestId }
        }
        const outgoing = data.outgoing.find((item) => item.userId === otherId)
        if (outgoing) {
          return { status: "outgoing", requestId: outgoing.requestId }
        }
        return { status: "none" }
      },
      isBusy: (key) => busyKeys.has(key),
      sendRequest: (otherId, name) =>
        run(
          [otherId],
          (token) => sendFriendRequest(otherId, token),
          `Friend request sent to ${name}.`
        ),
      acceptRequest: (requestId, name) =>
        run(
          requestKeys(requestId),
          (token) => acceptFriendRequest(requestId, token),
          `You and ${name} are now friends.`,
          withoutRequest(requestId)
        ),
      declineRequest: (requestId, name) =>
        run(
          requestKeys(requestId),
          (token) => deleteFriendRequest(requestId, token),
          `Declined ${name}’s friend request.`,
          withoutRequest(requestId)
        ),
      cancelRequest: (requestId, name) =>
        run(
          requestKeys(requestId),
          (token) => deleteFriendRequest(requestId, token),
          `Cancelled your request to ${name}.`,
          withoutRequest(requestId)
        ),
      unfriend: (otherId, name) =>
        run(
          [otherId],
          (token) => removeFriend(otherId, token),
          `${name} is no longer your friend.`,
          (current) => ({
            ...current,
            friends: current.friends.filter(
              (friend) => friend.userId !== otherId
            ),
          })
        ),
    }
  }, [busyKeys, data, error, reload, userId])

  return (
    <FriendsContext.Provider value={value}>{children}</FriendsContext.Provider>
  )
}

export function useFriends() {
  const context = useContext(FriendsContext)
  if (!context) {
    throw new Error("useFriends must be used within FriendsProvider.")
  }
  return context
}
