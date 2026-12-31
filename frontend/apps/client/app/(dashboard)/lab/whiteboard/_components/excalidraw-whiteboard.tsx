"use client"

import "@excalidraw/excalidraw/index.css"

import {
  CaptureUpdateAction,
  Excalidraw,
  Footer,
  MainMenu,
  newElementWith,
} from "@excalidraw/excalidraw"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import type {
  AppState,
  ExcalidrawProps,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types"
import { ExportIcon } from "@phosphor-icons/react"
import { useCallback, useEffect, useRef, useState } from "react"
import { useLabCanvas } from "../../_components/lab-booking-context"
import { useBoardShortcuts } from "../_hooks/use-board-shortcuts"
import { useCanvasCursor } from "../_hooks/use-canvas-cursor"
import { useCanvasSync } from "../_hooks/use-canvas-sync"
import { useStrokePalette } from "../_hooks/use-stroke-palette"
import { positionDots } from "../_lib/dot-grid"
import { keepSafeElements } from "../_lib/safe-paste"
import { CANVAS_BACKGROUND, EMPTY_SCENE } from "../_lib/scene-store"
import type { BackgroundMode } from "../_lib/whiteboard-sync"
import { BackgroundModePicker } from "./background-mode-picker"
import { BoardTitleBar } from "./board-title-bar"
import { ClearCanvasDialog } from "./clear-canvas-dialog"
import { RemoteCursor } from "./remote-cursor"
import { StrokePalette } from "./stroke-palette"
import "./whiteboard.css"

const UI_OPTIONS = {
  canvasActions: { changeViewBackgroundColor: false, clearCanvas: false },
  tools: { image: false },
} as const

const EXPORT_BACKGROUND = "#ffffff"

export function ExcalidrawWhiteboard({ bookingId }: { bookingId: string }) {
  const {
    getCanvasElements,
    getBoardSettings,
    renameBoard,
    changeBackgroundMode,
    subscribeToCanvas,
  } = useLabCanvas()

  const [initialData] = useState(() => ({
    ...EMPTY_SCENE,
    elements: getCanvasElements(),
  }))
  const [{ title, backgroundMode }, setSettings] = useState(getBoardSettings)
  const [zenMode, setZenMode] = useState(false)
  const [viewMode, setViewMode] = useState(false)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)

  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<HTMLDivElement>(null)
  const editorNameRef = useRef<string | null>(null)

  const { canvasError, syncChange } = useCanvasSync({
    bookingId,
    apiRef,
    initialElements: initialData.elements,
  })
  const { handlePointerUpdate, clearCursor, syncCursorView, cursorElementRef } =
    useCanvasCursor({
      bookingId,
      apiRef,
    })
  const {
    strokeColor,
    palettePosition,
    applyStrokeColor,
    closePalette,
    togglePalette,
  } = useStrokePalette({ apiRef, boardRef, hidden: zenMode || viewMode })

  useEffect(() => {
    positionDots(editorRef.current, {})
  }, [])

  const showSettings = useCallback(() => {
    const settings = getBoardSettings()
    setSettings(settings)
    if (editorNameRef.current !== null) {
      apiRef.current?.updateScene({
        appState: { name: settings.title },
        captureUpdate: CaptureUpdateAction.NEVER,
      })
    }
  }, [getBoardSettings])

  useEffect(
    () => subscribeToCanvas({ onSettings: showSettings }),
    [showSettings, subscribeToCanvas]
  )

  const handleRename = (nextTitle: string) => {
    renameBoard(nextTitle)
    showSettings()
  }

  const handleBackgroundChange = (mode: BackgroundMode) => {
    changeBackgroundMode(mode)
    showSettings()
  }

  const handleChange = (
    elements: readonly ExcalidrawElement[],
    appState: AppState
  ) => {
    // A pasted one never gets here. This is for opened files and the library.
    if (elements.some((item) => item.type === "iframe" && !item.isDeleted)) {
      apiRef.current?.updateScene({
        elements: elements.filter((item) => item.type !== "iframe"),
        captureUpdate: CaptureUpdateAction.NEVER,
      })
      return
    }

    positionDots(editorRef.current, appState)
    syncCursorView(appState)
    setZenMode(appState.zenModeEnabled)
    setViewMode(appState.viewModeEnabled)
    if (appState.zenModeEnabled || appState.viewModeEnabled) {
      closePalette()
    }

    if (appState.name && appState.name !== editorNameRef.current) {
      editorNameRef.current = appState.name
      if (
        appState.openDialog?.name === "imageExport" &&
        appState.name !== getBoardSettings().title
      ) {
        handleRename(appState.name)
      }
    }

    if (appState.openPopup === "elementStroke") {
      apiRef.current?.updateScene({
        appState: { openPopup: null },
        captureUpdate: CaptureUpdateAction.NEVER,
      })
      togglePalette()
    }

    if (
      appState.viewBackgroundColor !== CANVAS_BACKGROUND &&
      appState.openDialog?.name !== "imageExport"
    ) {
      apiRef.current?.updateScene({
        appState: { viewBackgroundColor: CANVAS_BACKGROUND },
        captureUpdate: CaptureUpdateAction.NEVER,
      })
    }

    syncChange(elements, appState)
  }

  const handlePaste: NonNullable<ExcalidrawProps["onPaste"]> = (data) => {
    if (!data.elements) return true
    const safe = data.programmaticAPI
      ? data.elements.filter((element) => element.type !== "iframe")
      : keepSafeElements(data.elements)
    if (safe.length < data.elements.length) {
      // Later, because Excalidraw's own update after a paste would hide it.
      setTimeout(() =>
        apiRef.current?.setToast({
          message: "Part of what you pasted can’t be used on this board.",
          closable: true,
        })
      )
    }
    // Excalidraw goes on with this same object.
    data.elements = safe
    return safe.length > 0
  }

  const clearBoard = () => {
    const api = apiRef.current
    if (!api) return
    api.updateScene({
      elements: api
        .getSceneElementsIncludingDeleted()
        .map((element) =>
          element.isDeleted
            ? element
            : newElementWith(element, { isDeleted: true })
        ),
      appState: { selectedElementIds: {}, selectedGroupIds: {} },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    })
    setClearDialogOpen(false)
  }

  const openImageExport = () => {
    apiRef.current?.updateScene({
      appState: {
        viewBackgroundColor: EXPORT_BACKGROUND,
        openDialog: { name: "imageExport" },
        openMenu: null,
      },
      captureUpdate: CaptureUpdateAction.NEVER,
    })
  }

  useBoardShortcuts({
    apiRef,
    clearDialogOpen,
    onExportImage: openImageExport,
    onClearBoard: () => setClearDialogOpen(true),
  })

  return (
    <div
      ref={boardRef}
      className="whiteboard-canvas relative h-full min-h-80 w-full overflow-hidden border"
      data-zen-mode={zenMode || undefined}
      onPointerLeave={clearCursor}
    >
      {!zenMode && (
        <BoardTitleBar
          title={title}
          viewMode={viewMode}
          onRename={handleRename}
          onClear={() => setClearDialogOpen(true)}
        />
      )}
      {canvasError && (
        <p
          role="alert"
          className="absolute top-12 right-3 z-20 max-w-sm rounded-md border bg-background/95 px-3 py-2 text-xs text-destructive shadow-sm"
        >
          {canvasError}
        </p>
      )}
      <div
        ref={editorRef}
        className="whiteboard-editor"
        data-background={backgroundMode}
      >
        <Excalidraw
          initialData={initialData}
          name={title}
          gridModeEnabled={backgroundMode === "grid"}
          UIOptions={UI_OPTIONS}
          excalidrawAPI={(api) => {
            apiRef.current = api
          }}
          theme="dark"
          isCollaborating
          handleKeyboardGlobally
          onChange={handleChange}
          onPaste={handlePaste}
          // The site blocks outside pages, so a pasted video link stays a link.
          validateEmbeddable={false}
          onPointerUpdate={handlePointerUpdate}
        >
          <MainMenu>
            <MainMenu.DefaultItems.LoadScene />
            <MainMenu.DefaultItems.SaveToActiveFile />
            <MainMenu.DefaultItems.Export />
            <MainMenu.Item
              icon={<ExportIcon />}
              shortcut="Ctrl+Shift+E"
              onSelect={openImageExport}
            >
              Export image...
            </MainMenu.Item>
            <MainMenu.DefaultItems.SearchMenu />
          </MainMenu>
          <Footer>
            <BackgroundModePicker
              value={backgroundMode}
              onChange={handleBackgroundChange}
            />
          </Footer>
        </Excalidraw>
        <RemoteCursor ref={cursorElementRef} />
      </div>
      {palettePosition && (
        <StrokePalette
          position={palettePosition}
          color={strokeColor}
          onSelect={applyStrokeColor}
        />
      )}
      <ClearCanvasDialog
        open={clearDialogOpen}
        onOpenChange={setClearDialogOpen}
        onConfirm={clearBoard}
      />
    </div>
  )
}
