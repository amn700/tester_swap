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
import { coalesce } from "@/lib/coalesce"
import { getMyLessons } from "@/lib/lesson-api"
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATION_PAGE_SIZE,
  parsePayload,
  type AppNotification,
  type NotificationType,
  type ParsedNotification,
} from "@/lib/notification-api"
import { isOwnAction } from "@/lib/notification-origin"

import { useRealtime } from "./realtime-provider"

export type NotificationEvent = {
  notification: AppNotification
  parsed: ParsedNotification
  own: boolean
}

type Listener = (event: NotificationEvent) => void

type NotificationsContextValue = {
  notifications: AppNotification[] | null
  unreadCount: number
  hasMore: boolean
  isLoadingMore: boolean
  error: string | null
  load: () => Promise<void>
  loadMore: () => Promise<void>
  markRead: (notification: AppNotification) => Promise<void>
  markAllRead: () => Promise<void>
  addListener: (listener: Listener) => () => void
}

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null
)

const CLEANUP_PAGES = 3
const MAX_PAGES_PER_LOAD = 5

export function NotificationsProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { accessToken, currentUser } = useAuth()
  const userId = currentUser?.id ?? null
  const { connectionCount, subscribe } = useRealtime()
  const [notifications, setNotifications] = useState<AppNotification[] | null>(
    null
  )
  const [unreadCount, setUnreadCount] = useState(0)
  const [nextPage, setNextPage] = useState<number | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const tokenRef = useRef(accessToken)
  const userIdRef = useRef(userId)
  const listWantedRef = useRef(false)
  const listenersRef = useRef(new Set<Listener>())
  const myLessonsRef = useRef<Promise<Set<string>> | null>(null)

  useEffect(() => {
    tokenRef.current = accessToken
    userIdRef.current = userId
  }, [accessToken, userId])

  const myLessonIds = useCallback(() => {
    const token = tokenRef.current
    if (!token) return Promise.resolve(new Set<string>())
    myLessonsRef.current ??= getMyLessons(token)
      .then((lessons) => new Set(lessons.map((lesson) => lesson.id)))
      .catch(() => {
        myLessonsRef.current = null
        return new Set<string>()
      })
    return myLessonsRef.current
  }, [])

  const classify = useCallback(
    async (notification: AppNotification): Promise<NotificationEvent> => {
      const parsed = parsePayload(notification)
      const needsLessons =
        parsed.kind === "lesson" && parsed.type === "LESSON_PAUSED"
      const ids = needsLessons ? await myLessonIds() : null
      return {
        notification,
        parsed,
        own: isOwnAction(parsed, { myLessonIds: ids }),
      }
    },
    [myLessonIds]
  )

  const keepOthers = useCallback(
    async (page: AppNotification[]) => {
      const events = await Promise.all(page.map(classify))
      const token = tokenRef.current
      const ownUnread = events.filter(
        (event) => event.own && !event.notification.readAt
      )
      if (token && ownUnread.length > 0) {
        await Promise.allSettled(
          ownUnread.map((event) =>
            markNotificationRead(event.notification.id, token)
          )
        )
      }
      return {
        others: events
          .filter((event) => !event.own)
          .map((event) => event.notification),
        markedOwn: ownUnread.length,
      }
    },
    [classify]
  )

  const collectOthers = useCallback(
    async (token: string, fromPage: number) => {
      const others: AppNotification[] = []
      let markedOwn = 0
      let page = fromPage
      let next: number | null = fromPage
      while (next !== null && others.length < NOTIFICATION_PAGE_SIZE) {
        if (page - fromPage >= MAX_PAGES_PER_LOAD) break
        const result = await getNotifications(token, page)
        const kept = await keepOthers(result.content)
        others.push(...kept.others)
        markedOwn += kept.markedOwn
        page++
        next = page < result.page.totalPages ? page : null
      }
      return { others, markedOwn, nextPage: next }
    },
    [keepOthers]
  )

  const reload = useCallback(async () => {
    const token = tokenRef.current
    const requestedFor = userIdRef.current
    if (!token || !requestedFor) return

    try {
      const page = listWantedRef.current
        ? await collectOthers(token, 0)
        : null
      const count = await getUnreadCount(token)
      if (userIdRef.current !== requestedFor) return
      setUnreadCount(count)
      if (page) {
        setNotifications(page.others)
        setNextPage(page.nextPage)
      }
      setError(null)
    } catch {
      if (userIdRef.current === requestedFor) {
        setError("Couldn’t load your notifications.")
      }
    }
  }, [collectOthers])

  const load = useCallback(() => {
    listWantedRef.current = true
    return reload()
  }, [reload])

  const loadMore = useCallback(async () => {
    const token = tokenRef.current
    const requestedFor = userIdRef.current
    if (!token || nextPage === null || isLoadingMore) return

    setIsLoadingMore(true)
    try {
      const { others, markedOwn, nextPage: after } = await collectOthers(
        token,
        nextPage
      )
      if (userIdRef.current !== requestedFor) return
      setNotifications((current) => {
        const shown = new Set(current?.map((item) => item.id))
        return [
          ...(current ?? []),
          ...others.filter((item) => !shown.has(item.id)),
        ]
      })
      setNextPage(after)
      if (markedOwn > 0) setUnreadCount(await getUnreadCount(token))
      setError(null)
    } catch {
      if (userIdRef.current === requestedFor) {
        setError("Couldn’t load older notifications.")
      }
    } finally {
      setIsLoadingMore(false)
    }
  }, [collectOthers, nextPage, isLoadingMore])

  useEffect(() => {
    if (!userId) return

    const seen = new Set<string>()
    const unsubscribe = subscribe("/user/queue/notifications", (body) => {
      const incoming = body as AppNotification
      if (seen.has(incoming.id)) return
      seen.add(incoming.id)

      void classify(incoming).then((event) => {
        if (userIdRef.current !== userId) return
        const { parsed } = event
        if (parsed.kind === "lesson" && myLessonsRef.current) {
          const lessonId = parsed.lessonId
          myLessonsRef.current = myLessonsRef.current.then((ids) => {
            const next = new Set(ids)
            if (parsed.type === "LESSON_DELETED") next.delete(lessonId)
            else if (event.own) next.add(lessonId)
            return next
          })
        }

        if (event.own) {
          const token = tokenRef.current
          if (token) void markNotificationRead(incoming.id, token).catch(() => {})
        } else {
          setNotifications((current) =>
            current && !current.some((item) => item.id === incoming.id)
              ? [incoming, ...current]
              : current
          )
          setUnreadCount((count) => count + 1)
        }

        for (const listener of listenersRef.current) listener(event)
      })
    })

    return () => {
      unsubscribe()
      listWantedRef.current = false
      myLessonsRef.current = null
      setNotifications(null)
      setNextPage(null)
      setUnreadCount(0)
      setError(null)
    }
  }, [userId, subscribe, classify])

  useEffect(() => {
    if (!userId) return
    let cancelled = false

    async function cleanUp() {
      const token = tokenRef.current
      if (!token) return
      try {
        for (let page = 0; page < CLEANUP_PAGES; page++) {
          const result = await getNotifications(token, page)
          if (cancelled) return
          await keepOthers(result.content)
          const anyUnread = result.content.some((item) => !item.readAt)
          if (!anyUnread || page + 1 >= result.page.totalPages) break
        }
        if (!cancelled) setUnreadCount(await getUnreadCount(token))
      } catch {
      }
    }

    void cleanUp()
    return () => {
      cancelled = true
    }
  }, [userId, keepOthers])

  useEffect(() => {
    if (userId) void reload()
  }, [userId, connectionCount, reload])

  const markRead = useCallback(
    async (notification: AppNotification) => {
      const token = tokenRef.current
      if (!token || notification.readAt) return

      const readAt = new Date().toISOString()
      setNotifications(
        (current) =>
          current?.map((item) =>
            item.id === notification.id ? { ...item, readAt } : item
          ) ?? null
      )
      setUnreadCount((count) => Math.max(0, count - 1))
      try {
        await markNotificationRead(notification.id, token)
      } catch {
        await reload()
        setError("Couldn’t mark the notification as read.")
      }
    },
    [reload]
  )

  const markAllRead = useCallback(async () => {
    const token = tokenRef.current
    if (!token) return

    const readAt = new Date().toISOString()
    setNotifications(
      (current) =>
        current?.map((item) => (item.readAt ? item : { ...item, readAt })) ??
        null
    )
    setUnreadCount(0)
    try {
      await markAllNotificationsRead(token)
    } catch {
      await reload()
      setError("Couldn’t mark your notifications as read.")
    }
  }, [reload])

  const addListener = useCallback((listener: Listener) => {
    listenersRef.current.add(listener)
    return () => {
      listenersRef.current.delete(listener)
    }
  }, [])

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      hasMore: nextPage !== null,
      isLoadingMore,
      error,
      load,
      loadMore,
      markRead,
      markAllRead,
      addListener,
    }),
    [
      notifications,
      unreadCount,
      nextPage,
      isLoadingMore,
      error,
      load,
      loadMore,
      markRead,
      markAllRead,
      addListener,
    ]
  )

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationsContext)
  if (!context) {
    throw new Error(
      "useNotifications must be used within NotificationsProvider."
    )
  }
  return context
}

type Match =
  | readonly NotificationType[]
  | ((event: NotificationEvent) => boolean)

export function useNotificationEvent(
  match: Match,
  onEvent: () => void,
  delayMs = 300
) {
  const { addListener } = useNotifications()
  const matchRef = useRef(match)
  const onEventRef = useRef(onEvent)

  useEffect(() => {
    matchRef.current = match
    onEventRef.current = onEvent
  })

  useEffect(() => {
    const burst = coalesce(() => onEventRef.current(), delayMs)
    const removeListener = addListener((event) => {
      const test = matchRef.current
      const matches =
        typeof test === "function"
          ? test(event)
          : test.includes(event.notification.type as NotificationType)
      if (matches) burst.trigger()
    })
    return () => {
      removeListener()
      burst.cancel()
    }
  }, [addListener, delayMs])
}
