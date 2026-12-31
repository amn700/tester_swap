import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types"
import { useEffect, useEffectEvent, type RefObject } from "react"

const DIALOG_KEYS = new Set(["Escape", "Tab", "Enter", " "])

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.matches("input:not([type=radio]), textarea, select"))
  )
}

export function useBoardShortcuts({
  apiRef,
  clearDialogOpen,
  onExportImage,
  onClearBoard,
}: {
  apiRef: RefObject<ExcalidrawImperativeAPI | null>
  clearDialogOpen: boolean
  onExportImage: () => void
  onClearBoard: () => void
}) {
  const onExport = useEffectEvent(onExportImage)
  const onClear = useEffectEvent(onClearBoard)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (clearDialogOpen) {
        if (!DIALOG_KEYS.has(event.key)) event.stopPropagation()
        return
      }
      const appState = apiRef.current?.getAppState()
      if (
        !appState ||
        appState.openDialog ||
        !(event.ctrlKey || event.metaKey) ||
        isTypingTarget(event.target)
      ) {
        return
      }

      const isClear = event.key === "Delete" || event.key === "Backspace"
      const isExport = event.shiftKey && event.key.toLowerCase() === "e"
      if (!isExport && !isClear) return
      event.preventDefault()
      event.stopPropagation()
      if (isExport) onExport()
      else if (!appState.viewModeEnabled) onClear()
    }

    window.addEventListener("keydown", handleKeyDown, true)
    return () => window.removeEventListener("keydown", handleKeyDown, true)
  }, [apiRef, clearDialogOpen])
}
