"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import { useRealtime } from "@/app/(dashboard)/_shared/components/realtime-provider"
import { useAuth } from "@/components/auth-provider"
import type { Booking } from "@/lib/session-api"
import {
  CANVAS_SYNC_REQUEST,
  createElementAssembler,
  isNewerTitle,
  loadCanvasFromStorage,
  MAX_TITLE_LENGTH,
  mergeCanvasElements,
  parseCanvasElements,
  parseCanvasMessage,
  saveCanvasToStorage,
  serializeCanvasChanges,
  sortCanvasElements,
  type BackgroundMode,
  type BoardSettings,
  type CanvasPointerPosition,
} from "../whiteboard/_lib/whiteboard-sync"
import { DEFAULT_BOARD_SETTINGS } from "../whiteboard/_lib/scene-store"
import {
  hasPeerTimedOut,
  parseSessionPresenceMessage,
  PRESENCE_PING,
  PRESENCE_PING_INTERVAL_MS,
  PRESENCE_PONG,
  RECONNECT_GRACE_MS,
} from "./session-presence"

const LabBookingContext = createContext<Booking | null>(null)

export type LabRoomPresence =
  | { status: "checking" | "connecting" }
  | { status: "online" }
  | { status: "offline"; reconnectDeadline: number }

const LabRoomPresenceContext = createContext<LabRoomPresence | null>(null)

export type RemoteCanvasPointer = {
  from: string
  username: string
  pointer: CanvasPointerPosition
  button: "up" | "down"
  idle: boolean
}

type LabCanvasContextValue = {
  getCanvasElements: () => ExcalidrawElement[]
  rememberCanvasElements: (elements: readonly ExcalidrawElement[]) => void
  getBoardSettings: () => BoardSettings
  renameBoard: (title: string) => void
  changeBackgroundMode: (mode: BackgroundMode) => void
  subscribeToCanvas: (listener: CanvasListener) => () => void
}

type CanvasListener = {
  onElements?: (elements: readonly ExcalidrawElement[]) => void
  onPointer?: (pointer: RemoteCanvasPointer | null) => void
  onSettings?: (settings: BoardSettings) => void
}

const LabCanvasContext = createContext<LabCanvasContextValue | null>(null)

export function LabBookingProvider({
  booking,
  children,
}: {
  booking: Booking
  children: React.ReactNode
}) {
  const { currentUser } = useAuth()
  const {
    isConnected: realtimeConnected,
    subscribe: subscribeRealtime,
    publish: publishRealtime,
  } = useRealtime()
  const elementsByIdRef = useRef(new Map<string, ExcalidrawElement>())
  const settingsRef = useRef(DEFAULT_BOARD_SETTINGS)
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const presenceId = useId()
  const presenceSequenceRef = useRef(0)
  const pendingPresencePingsRef = useRef(new Set<string>())
  const lastPresenceResponseAtRef = useRef<number | null>(null)
  const hasSeenPartnerRef = useRef(false)
  const canvasListenersRef = useRef(new Set<CanvasListener>())
  const [canvasHydrated, setCanvasHydrated] = useState(false)
  const [roomPresence, setRoomPresence] = useState<LabRoomPresence>({
    status: "checking",
  })
  const partnerId =
    currentUser?.id === booking.teacherId
      ? booking.learnerId
      : currentUser?.id === booking.learnerId
        ? booking.teacherId
        : null

  const getCanvasElements = useCallback(
    () => sortCanvasElements([...elementsByIdRef.current.values()]),
    []
  )
  const subscribeToCanvas = useCallback((listener: CanvasListener) => {
    canvasListenersRef.current.add(listener)
    return () => {
      canvasListenersRef.current.delete(listener)
    }
  }, [])
  const getBoardSettings = useCallback(() => settingsRef.current, [])
  const publishTitle = useCallback(() => {
    const { title, titleRevision } = settingsRef.current
    if (titleRevision === 0) return
    publishRealtime("/app/canvas.draw", {
      bookingId: booking.id,
      data: JSON.stringify({ type: "title", title, titleRevision }),
    })
  }, [booking.id, publishRealtime])
  const publishCanvasSnapshot = useCallback(() => {
    publishTitle()
    const { messages } = serializeCanvasChanges(getCanvasElements())
    for (const data of messages) {
      const sent = publishRealtime("/app/canvas.draw", {
        bookingId: booking.id,
        data,
      })
      if (!sent) return
    }
  }, [booking.id, getCanvasElements, publishRealtime, publishTitle])
  const scheduleCanvasPersistence = useCallback(() => {
    if (persistTimerRef.current) clearTimeout(persistTimerRef.current)
    persistTimerRef.current = setTimeout(() => {
      persistTimerRef.current = null
      saveCanvasToStorage(booking.id, getCanvasElements(), settingsRef.current)
    }, 200)
  }, [booking.id, getCanvasElements])
  const rememberCanvasElements = useCallback(
    (elements: readonly ExcalidrawElement[]) => {
      if (elements.length === 0) return
      mergeCanvasElements(elementsByIdRef.current, elements)
      scheduleCanvasPersistence()
    },
    [scheduleCanvasPersistence]
  )
  const renameBoard = useCallback(
    (title: string) => {
      settingsRef.current = {
        ...settingsRef.current,
        title: title.slice(0, MAX_TITLE_LENGTH),
        titleRevision: settingsRef.current.titleRevision + 1,
      }
      scheduleCanvasPersistence()
      publishTitle()
    },
    [publishTitle, scheduleCanvasPersistence]
  )
  const changeBackgroundMode = useCallback(
    (backgroundMode: BackgroundMode) => {
      settingsRef.current = { ...settingsRef.current, backgroundMode }
      scheduleCanvasPersistence()
    },
    [scheduleCanvasPersistence]
  )

  useEffect(() => {
    const { elements, settings } = loadCanvasFromStorage(booking.id)
    if (mergeCanvasElements(elementsByIdRef.current, elements)) {
      canvasListenersRef.current.forEach((listener) =>
        listener.onElements?.(elements)
      )
    }
    if (settings) {
      settingsRef.current = settings
      canvasListenersRef.current.forEach((listener) =>
        listener.onSettings?.(settings)
      )
    }
    setCanvasHydrated(true)
  }, [booking.id])

  useEffect(() => {
    const flushCanvasPersistence = () => {
      if (!canvasHydrated) return
      if (persistTimerRef.current) {
        clearTimeout(persistTimerRef.current)
        persistTimerRef.current = null
      }
      saveCanvasToStorage(booking.id, getCanvasElements(), settingsRef.current)
    }

    window.addEventListener("pagehide", flushCanvasPersistence)
    return () => {
      window.removeEventListener("pagehide", flushCanvasPersistence)
      flushCanvasPersistence()
    }
  }, [booking.id, canvasHydrated, getCanvasElements])

  useEffect(() => {
    let pointerTimeout: ReturnType<typeof setTimeout> | null = null
    const assembleElement = createElementAssembler()
    const emitPointer = (pointer: RemoteCanvasPointer | null) =>
      canvasListenersRef.current.forEach((listener) =>
        listener.onPointer?.(pointer)
      )
    const unsubscribe = subscribeRealtime("/user/queue/canvas", (event) => {
      try {
        if (
          typeof event !== "object" ||
          event === null ||
          !("bookingId" in event) ||
          event.bookingId !== booking.id ||
          !("from" in event) ||
          typeof event.from !== "string" ||
          !("data" in event) ||
          typeof event.data !== "string"
        ) {
          return
        }

        const username =
          event.from === booking.teacherId
            ? booking.teacherName
            : event.from === booking.learnerId
              ? booking.learnerName
              : null
        if (!username || event.from !== partnerId) return

        const data: unknown = JSON.parse(event.data)
        const presenceMessage = parseSessionPresenceMessage(data)
        if (presenceMessage?.type === PRESENCE_PING) {
          publishRealtime("/app/canvas.draw", {
            bookingId: booking.id,
            data: JSON.stringify({
              type: PRESENCE_PONG,
              id: presenceMessage.id,
            }),
          })
          return
        }
        if (presenceMessage?.type === PRESENCE_PONG) {
          if (pendingPresencePingsRef.current.delete(presenceMessage.id)) {
            pendingPresencePingsRef.current.clear()
            lastPresenceResponseAtRef.current = Date.now()
            hasSeenPartnerRef.current = true
            setRoomPresence((presence) => {
              if (presence.status === "online") return presence
              if (
                presence.status === "offline" &&
                presence.reconnectDeadline <= Date.now()
              ) {
                return presence
              }
              return { status: "online" }
            })
          }
          return
        }

        const message = parseCanvasMessage(data)
        if (!message) return

        if (message.type === "title") {
          if (!isNewerTitle(message, settingsRef.current)) return
          const { title, titleRevision } = message
          const settings = { ...settingsRef.current, title, titleRevision }
          settingsRef.current = settings
          scheduleCanvasPersistence()
          canvasListenersRef.current.forEach((listener) =>
            listener.onSettings?.(settings)
          )
          return
        }

        if (message.type === CANVAS_SYNC_REQUEST) {
          publishCanvasSnapshot()
          return
        }

        if (message.type === "pointer") {
          if (pointerTimeout) clearTimeout(pointerTimeout)
          pointerTimeout = null
          if (message.pointer === null) {
            emitPointer(null)
            return
          }
          const remotePointer = {
            from: event.from,
            username,
            pointer: message.pointer,
            button: message.button,
            idle: false,
          }
          emitPointer(remotePointer)
          pointerTimeout = setTimeout(
            () => emitPointer({ ...remotePointer, idle: true }),
            3000
          )
          return
        }

        const incoming =
          message.type === "element-part"
            ? assembleElement(message)
            : parseCanvasElements(message.elements)
        if (mergeCanvasElements(elementsByIdRef.current, incoming)) {
          scheduleCanvasPersistence()
          canvasListenersRef.current.forEach((listener) =>
            listener.onElements?.(incoming)
          )
        }
      } catch {}
    })

    return () => {
      unsubscribe()
      if (pointerTimeout) clearTimeout(pointerTimeout)
    }
  }, [
    booking,
    partnerId,
    publishCanvasSnapshot,
    publishRealtime,
    scheduleCanvasPersistence,
    subscribeRealtime,
  ])

  useEffect(() => {
    if (!realtimeConnected) {
      lastPresenceResponseAtRef.current = null
      pendingPresencePingsRef.current.clear()
      setRoomPresence({ status: "connecting" })
      return
    }
    if (!canvasHydrated) return

    const startedAt = Date.now()
    lastPresenceResponseAtRef.current = null
    pendingPresencePingsRef.current.clear()
    setRoomPresence({ status: "checking" })

    const sendPresencePing = () => {
      const id = `${presenceId}:${++presenceSequenceRef.current}`
      pendingPresencePingsRef.current.add(id)
      if (pendingPresencePingsRef.current.size > 3) {
        const oldest = pendingPresencePingsRef.current.values().next().value
        if (oldest) pendingPresencePingsRef.current.delete(oldest)
      }

      const sent = publishRealtime("/app/canvas.draw", {
        bookingId: booking.id,
        data: JSON.stringify({ type: PRESENCE_PING, id }),
      })
      if (!sent) pendingPresencePingsRef.current.delete(id)
    }

    sendPresencePing()
    const pingInterval = window.setInterval(
      sendPresencePing,
      PRESENCE_PING_INTERVAL_MS
    )
    const timeoutInterval = window.setInterval(() => {
      if (!hasSeenPartnerRef.current) return
      const now = Date.now()
      if (!hasPeerTimedOut(startedAt, lastPresenceResponseAtRef.current, now)) {
        return
      }

      setRoomPresence((presence) =>
        presence.status === "offline"
          ? presence
          : { status: "offline", reconnectDeadline: now + RECONNECT_GRACE_MS }
      )
    }, 1000)

    return () => {
      window.clearInterval(pingInterval)
      window.clearInterval(timeoutInterval)
      pendingPresencePingsRef.current.clear()
    }
  }, [
    booking.id,
    canvasHydrated,
    presenceId,
    publishRealtime,
    realtimeConnected,
  ])

  const partnerOnline = roomPresence.status === "online"
  useEffect(() => {
    if (!partnerOnline) return
    publishCanvasSnapshot()
    publishRealtime("/app/canvas.draw", {
      bookingId: booking.id,
      data: JSON.stringify({ type: CANVAS_SYNC_REQUEST }),
    })
  }, [booking.id, partnerOnline, publishCanvasSnapshot, publishRealtime])

  const canvasValue = useMemo(
    () => ({
      getCanvasElements,
      rememberCanvasElements,
      getBoardSettings,
      renameBoard,
      changeBackgroundMode,
      subscribeToCanvas,
    }),
    [
      getCanvasElements,
      rememberCanvasElements,
      getBoardSettings,
      renameBoard,
      changeBackgroundMode,
      subscribeToCanvas,
    ]
  )

  return (
    <LabBookingContext.Provider value={booking}>
      <LabRoomPresenceContext.Provider value={roomPresence}>
        <LabCanvasContext.Provider value={canvasValue}>
          {children}
        </LabCanvasContext.Provider>
      </LabRoomPresenceContext.Provider>
    </LabBookingContext.Provider>
  )
}

export function useLabBooking() {
  const booking = useContext(LabBookingContext)
  if (!booking) throw new Error("This page requires an open session.")
  return booking
}

export function useLabCanvas() {
  const context = useContext(LabCanvasContext)
  if (!context) throw new Error("This page requires an open session.")
  return context
}

export function useLabRoomPresence() {
  const context = useContext(LabRoomPresenceContext)
  if (!context) throw new Error("This page requires an open session.")
  return context
}
