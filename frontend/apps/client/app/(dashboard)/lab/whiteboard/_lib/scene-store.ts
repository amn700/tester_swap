import type { ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types"
import { DEFAULT_STROKE_COLOR } from "./palette"
import type { BoardSettings } from "./whiteboard-sync"

export const CANVAS_BACKGROUND = "transparent"

export const DEFAULT_BOARD_SETTINGS: BoardSettings = {
  title: "Untitled board",
  titleRevision: 0,
  backgroundMode: "plain",
}

export const EMPTY_SCENE: ExcalidrawInitialDataState = {
  elements: [],
  files: {},
  appState: {
    currentItemStrokeColor: DEFAULT_STROKE_COLOR,
    viewBackgroundColor: CANVAS_BACKGROUND,
  },
}
