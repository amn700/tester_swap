import { CaptureUpdateAction, UserIdleState } from "@excalidraw/excalidraw"
import type {
  AppState,
  Collaborator,
  ExcalidrawImperativeAPI,
  SocketId,
} from "@excalidraw/excalidraw/types"
import { useCallback, useEffect, useRef, type RefObject } from "react"
import { useRealtime } from "@/app/(dashboard)/_shared/components/realtime-provider"
import {
  useLabCanvas,
  useLabRoomPresence,
  type RemoteCanvasPointer,
} from "../../_components/lab-booking-context"
import type { CanvasPointerPosition } from "../_lib/whiteboard-sync"

export const REMOTE_CURSOR_COLOR = "#db2777"

type ViewTransform = Pick<AppState, "scrollX" | "scrollY" | "zoom">

export function useCanvasCursor({
  bookingId,
  apiRef,
}: {
  bookingId: string
  apiRef: RefObject<ExcalidrawImperativeAPI | null>
}) {
  const { publish: publishRealtime } = useRealtime()
  const { subscribeToCanvas } = useLabCanvas()
  const presence = useLabRoomPresence()
  const cursorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingCursorRef = useRef<{
    pointer: CanvasPointerPosition
    button: "up" | "down"
  } | null>(null)
  const cursorPublishedRef = useRef(false)

  const cursorElementRef = useRef<HTMLDivElement>(null)
  const remotePointerRef = useRef<RemoteCanvasPointer | null>(null)
  const viewRef = useRef<ViewTransform | null>(null)
  const partnerOnline = presence.status === "online"

  const paintCursor = useCallback(() => {
    const element = cursorElementRef.current
    if (!element) return
    const remotePointer = remotePointerRef.current
    const view = viewRef.current ?? apiRef.current?.getAppState()
    if (!remotePointer || !view || !partnerOnline) {
      element.hidden = true
      return
    }

    const zoom = view.zoom.value
    const x = (remotePointer.pointer.x + view.scrollX) * zoom
    const y = (remotePointer.pointer.y + view.scrollY) * zoom
    element.hidden = false
    element.style.transform = `translate3d(${x}px, ${y}px, 0)`
    element.dataset.idle = String(remotePointer.idle)
    element.dataset.pressed = String(remotePointer.button === "down")
    const label = element.querySelector<HTMLElement>("[data-cursor-label]")
    if (label && label.textContent !== remotePointer.username) {
      label.textContent = remotePointer.username
    }
  }, [apiRef, partnerOnline])

  const showRemotePointer = useCallback(
    (remotePointer: RemoteCanvasPointer | null) => {
      remotePointerRef.current = remotePointer
      paintCursor()

      const collaborators = new Map<SocketId, Collaborator>()
      if (remotePointer) {
        const socketId = remotePointer.from as SocketId
        collaborators.set(socketId, {
          id: remotePointer.from,
          socketId,
          username: remotePointer.username,
          pointer: {
            ...remotePointer.pointer,
            renderCursor: false,
            laserColor: REMOTE_CURSOR_COLOR,
          },
          button: remotePointer.button,
          userState: remotePointer.idle
            ? UserIdleState.IDLE
            : UserIdleState.ACTIVE,
        })
      }

      apiRef.current?.updateScene({
        collaborators,
        captureUpdate: CaptureUpdateAction.NEVER,
      })
    },
    [apiRef, paintCursor]
  )

  const syncCursorView = useCallback(
    ({ scrollX, scrollY, zoom }: AppState) => {
      const view = viewRef.current
      if (
        view &&
        view.scrollX === scrollX &&
        view.scrollY === scrollY &&
        view.zoom.value === zoom.value
      ) {
        return
      }
      viewRef.current = { scrollX, scrollY, zoom }
      paintCursor()
    },
    [paintCursor]
  )

  const publishCursor = useCallback(
    (
      cursor: {
        pointer: CanvasPointerPosition
        button: "up" | "down"
      } | null
    ) =>
      publishRealtime("/app/canvas.draw", {
        bookingId,
        data: JSON.stringify(
          cursor
            ? { type: "pointer", ...cursor }
            : { type: "pointer", pointer: null }
        ),
      }),
    [bookingId, publishRealtime]
  )

  const flushCursor = useCallback(() => {
    cursorTimerRef.current = null
    const cursor = pendingCursorRef.current
    if (!cursor) return
    if (publishCursor(cursor)) cursorPublishedRef.current = true
  }, [publishCursor])

  const handlePointerUpdate = useCallback(
    ({
      pointer,
      button,
    }: {
      pointer: CanvasPointerPosition
      button: "up" | "down"
    }) => {
      pendingCursorRef.current = { pointer, button }
      if (!cursorTimerRef.current) {
        cursorTimerRef.current = setTimeout(flushCursor, 50)
      }
    },
    [flushCursor]
  )

  const clearCursor = useCallback(() => {
    if (cursorTimerRef.current) {
      clearTimeout(cursorTimerRef.current)
      cursorTimerRef.current = null
    }
    pendingCursorRef.current = null
    if (cursorPublishedRef.current) publishCursor(null)
    cursorPublishedRef.current = false
  }, [publishCursor])

  useEffect(
    () => subscribeToCanvas({ onPointer: showRemotePointer }),
    [showRemotePointer, subscribeToCanvas]
  )

  useEffect(() => paintCursor(), [paintCursor])

  useEffect(() => () => clearCursor(), [clearCursor])

  return { handlePointerUpdate, clearCursor, syncCursorView, cursorElementRef }
}
