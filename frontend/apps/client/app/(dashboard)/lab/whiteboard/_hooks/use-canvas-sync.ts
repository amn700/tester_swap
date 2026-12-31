import {
  CaptureUpdateAction,
  reconcileElements,
  restoreElements,
} from "@excalidraw/excalidraw"
import type { RemoteExcalidrawElement } from "@excalidraw/excalidraw/data/reconcile"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import type {
  AppState,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types"
import { useCallback, useEffect, useRef, useState, type RefObject } from "react"
import { useRealtime } from "@/app/(dashboard)/_shared/components/realtime-provider"
import { useLabCanvas } from "../../_components/lab-booking-context"
import {
  elementVersionKey,
  isSafeElement,
  serializeCanvasChanges,
  sortCanvasElements,
} from "../_lib/whiteboard-sync"

const PUBLISH_DELAY_MS = 50
const MAX_PUBLISH_DELAY_MS = 500

function isBeingEdited(id: string, appState: AppState) {
  return (
    id === appState.editingTextElement?.id ||
    id === appState.resizingElement?.id ||
    id === appState.newElement?.id
  )
}

export function useCanvasSync({
  bookingId,
  apiRef,
  initialElements,
}: {
  bookingId: string
  apiRef: RefObject<ExcalidrawImperativeAPI | null>
  initialElements: readonly ExcalidrawElement[]
}) {
  const {
    isConnected: realtimeConnected,
    subscribe: subscribeRealtime,
    publish: publishRealtime,
  } = useRealtime()
  const { getCanvasElements, rememberCanvasElements, subscribeToCanvas } =
    useLabCanvas()
  const [canvasError, setCanvasError] = useState<string | null>(null)
  const [sentVersions] = useState(
    () =>
      new Map(
        initialElements.map((element) => [
          element.id,
          elementVersionKey(element),
        ])
      )
  )
  const sceneReadyRef = useRef(false)
  const deferredElementsRef = useRef(new Map<string, ExcalidrawElement>())
  const publishDelayRef = useRef(PUBLISH_DELAY_MS)
  const pendingElementsRef = useRef(new Map<string, ExcalidrawElement>())
  const publishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const applyRemoteElements = useCallback(
    (incoming: readonly ExcalidrawElement[]) => {
      const api = apiRef.current
      if (!api || !sceneReadyRef.current || incoming.length === 0) return

      const appState = api.getAppState()
      for (const element of incoming) {
        sentVersions.set(element.id, elementVersionKey(element))
        if (isBeingEdited(element.id, appState)) {
          deferredElementsRef.current.set(element.id, element)
        }
      }

      const restored = restoreElements(sortCanvasElements(incoming), null)
      api.updateScene({
        elements: reconcileElements(
          api.getSceneElementsIncludingDeleted(),
          restored as RemoteExcalidrawElement[],
          appState
        ),
        captureUpdate: CaptureUpdateAction.NEVER,
      })
    },
    [apiRef, sentVersions]
  )

  const flushCanvasChanges = useCallback(() => {
    publishTimerRef.current = null
    if (!realtimeConnected) {
      setCanvasError(
        "Canvas is reconnecting. Your changes will send when it reconnects."
      )
      return
    }

    const pendingElements = [...pendingElementsRef.current.values()]
    const { messages, tooLarge } = serializeCanvasChanges(pendingElements)
    pendingElementsRef.current.clear()
    publishDelayRef.current = Math.min(
      MAX_PUBLISH_DELAY_MS,
      PUBLISH_DELAY_MS * Math.max(1, messages.length)
    )

    if (tooLarge > 0) {
      setCanvasError(
        "A drawing was too large to share with your session partner."
      )
    }

    for (const data of messages) {
      const published = publishRealtime("/app/canvas.draw", { bookingId, data })
      if (!published) {
        for (const element of pendingElements) {
          pendingElementsRef.current.set(element.id, element)
        }
        setCanvasError(
          "Canvas is reconnecting. Your changes will send when it reconnects."
        )
        return
      }
    }

    if (messages.length > 0 && tooLarge === 0) setCanvasError(null)
  }, [bookingId, publishRealtime, realtimeConnected])

  useEffect(() => {
    const unsubscribeErrors = subscribeRealtime(
      "/user/queue/errors",
      (error) => {
        if (typeof error !== "object" || error === null || !("code" in error)) {
          return
        }
        if (error.code === "CHAT_CLOSED") {
          setCanvasError("This session is no longer open.")
        } else if (error.code === "BOOKING_NOT_FOUND") {
          setCanvasError("You are not a participant in this session.")
        }
      }
    )

    return () => {
      unsubscribeErrors()
    }
  }, [subscribeRealtime])

  useEffect(
    () => subscribeToCanvas({ onElements: applyRemoteElements }),
    [applyRemoteElements, subscribeToCanvas]
  )

  const flushCanvasChangesRef = useRef(flushCanvasChanges)
  useEffect(() => {
    flushCanvasChangesRef.current = flushCanvasChanges
  }, [flushCanvasChanges])
  useEffect(
    () => () => {
      if (!publishTimerRef.current) return
      clearTimeout(publishTimerRef.current)
      flushCanvasChangesRef.current()
    },
    []
  )

  useEffect(() => {
    if (
      !realtimeConnected ||
      pendingElementsRef.current.size === 0 ||
      publishTimerRef.current
    ) {
      return
    }
    publishTimerRef.current = setTimeout(
      () => flushCanvasChangesRef.current(),
      0
    )
  }, [realtimeConnected])

  const syncChange = (
    elements: readonly ExcalidrawElement[],
    appState: AppState
  ) => {
    const changed: ExcalidrawElement[] = [];
    let hasImage = false;
    let hasUnsafeElement = false;

    for (const element of elements) {
      const version = elementVersionKey(element);

      if (sentVersions.get(element.id) === version) continue;
      sentVersions.set(element.id, version)
      if (isSafeElement(element)) {
        changed.push(element)
        pendingElementsRef.current.set(element.id, element)
      } else if (!element.isDeleted) {
        if (element.type === "image") hasImage = true
        else hasUnsafeElement = true
      }
    }
    rememberCanvasElements(changed)
    if (hasUnsafeElement) {
      setCanvasError(
        "Something on this board can't be shared or saved. Only you can see it."
      )
    }
    if (hasImage) {
      setCanvasError(
        "Images can't be shared or saved. Only you can see them on this board."
      )
    }

    if (changed.length > 0 && !publishTimerRef.current) {
      publishTimerRef.current = setTimeout(
        () => flushCanvasChangesRef.current(),
        publishDelayRef.current
      )
    }

    if (!sceneReadyRef.current) {
      sceneReadyRef.current = true
      const missed = getCanvasElements().filter(
        (element) => sentVersions.get(element.id) !== elementVersionKey(element)
      )
      applyRemoteElements(missed)
    } else if (deferredElementsRef.current.size > 0) {
      const ready = [...deferredElementsRef.current.values()].filter(
        (element) => !isBeingEdited(element.id, appState)
      )
      for (const element of ready) {
        deferredElementsRef.current.delete(element.id)
      }
      applyRemoteElements(ready)
    }
  }

  return { canvasError, syncChange }
}
