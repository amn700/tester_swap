import { restoreElements } from "@excalidraw/excalidraw"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"

import { isSafeElement } from "./whiteboard-sync"

// Restored first, as Excalidraw does itself: shapes copied from an older version
// lack some fields. Images stay, they are only ever shown to the person pasting.
export function keepSafeElements(elements: readonly ExcalidrawElement[]) {
  return elements.filter((element) => {
    try {
      const [restored] = restoreElements([element], null)
      return restored?.type === "image" || isSafeElement(restored)
    } catch {
      return false
    }
  })
}
