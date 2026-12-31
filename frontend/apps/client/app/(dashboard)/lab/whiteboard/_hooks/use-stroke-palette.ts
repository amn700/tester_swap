import { CaptureUpdateAction, newElementWith } from "@excalidraw/excalidraw"
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types"
import { useEffect, useRef, useState, type RefObject } from "react"
import { DEFAULT_STROKE_COLOR } from "../_lib/palette"

export type PalettePosition = {
  left: number
  top: number
  width: number
  maxHeight: number
}

const STROKE_TRIGGER = '.color-picker-container button[aria-label="Stroke"]'

export function useStrokePalette({
  apiRef,
  boardRef,
  hidden,
}: {
  apiRef: RefObject<ExcalidrawImperativeAPI | null>
  boardRef: RefObject<HTMLDivElement | null>
  hidden: boolean
}) {
  const [strokeColor, setStrokeColor] = useState<string>(DEFAULT_STROKE_COLOR)
  const [palettePosition, setPalettePosition] =
    useState<PalettePosition | null>(null)
  const strokeTriggerRef = useRef<HTMLButtonElement | null>(null)
  const paletteOpen = palettePosition !== null && !hidden

  const applyStrokeColor = (color: string) => {
    const api = apiRef.current
    if (!api) return

    const { selectedElementIds } = api.getAppState()
    api.updateScene({
      elements: api
        .getSceneElementsIncludingDeleted()
        .map((element) =>
          !element.isDeleted &&
          (selectedElementIds[element.id] ||
            (element.type === "text" &&
              element.containerId &&
              selectedElementIds[element.containerId]))
            ? newElementWith(element, { strokeColor: color })
            : element
        ),
      appState: { currentItemStrokeColor: color },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    })
    setStrokeColor(color)
    setPalettePosition(null)
  }

  useEffect(() => {
    const handleStrokeTrigger = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const trigger = event.target.closest<HTMLButtonElement>(STROKE_TRIGGER)
      const api = apiRef.current
      const board = boardRef.current?.getBoundingClientRect()
      if (!trigger || !api || !board) return
      event.preventDefault()
      event.stopPropagation()

      const appState = api.getAppState()
      const selected = api
        .getSceneElements()
        .find((element) => appState.selectedElementIds[element.id])
      setStrokeColor(selected?.strokeColor ?? appState.currentItemStrokeColor)

      const rect = trigger.getBoundingClientRect()
      const width = Math.min(288, board.width - 16)
      const maxHeight = Math.min(512, board.height - 16)
      const right = rect.right - board.left + 8
      strokeTriggerRef.current = trigger
      setPalettePosition((current) =>
        current
          ? null
          : {
              left:
                right + width <= board.width - 8
                  ? right
                  : Math.max(8, rect.left - board.left - width - 8),
              top: Math.max(
                8,
                Math.min(rect.top - board.top, board.height - maxHeight - 8)
              ),
              width,
              maxHeight,
            }
      )
    }

    document.addEventListener("click", handleStrokeTrigger, true)
    return () =>
      document.removeEventListener("click", handleStrokeTrigger, true)
  }, [apiRef, boardRef])

  useEffect(() => {
    if (!paletteOpen) return

    const closePalette = () => setPalettePosition(null)
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Element &&
        !event.target.closest(`.whiteboard-palette-panel, ${STROKE_TRIGGER}`)
      ) {
        closePalette()
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      event.stopPropagation()
      closePalette()
      strokeTriggerRef.current?.focus({ preventScroll: true })
    }

    document.addEventListener("pointerdown", handlePointerDown, true)
    document.addEventListener("keydown", handleKeyDown, true)
    window.addEventListener("resize", closePalette)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true)
      document.removeEventListener("keydown", handleKeyDown, true)
      window.removeEventListener("resize", closePalette)
    }
  }, [paletteOpen])

  return {
    strokeColor,
    palettePosition: paletteOpen ? palettePosition : null,
    applyStrokeColor,
    closePalette: () => setPalettePosition(null),
    togglePalette: () =>
      boardRef.current
        ?.querySelector<HTMLButtonElement>(STROKE_TRIGGER)
        ?.click(),
  }
}
