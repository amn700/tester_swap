import type { AppState } from "@excalidraw/excalidraw/types"

const DOT_SPACING = 20

export function positionDots(
  editor: HTMLElement | null,
  { scrollX = 0, scrollY = 0, zoom }: Partial<AppState>
) {
  if (!editor) return
  const scale = zoom?.value ?? 1
  let spacing = DOT_SPACING * scale
  while (spacing < 14) spacing *= 2
  while (spacing >= 28) spacing /= 2
  const offset = (scroll: number) =>
    `${(scroll * scale - spacing / 2) % spacing}px`

  editor.style.setProperty("--dot-spacing", `${spacing}px`)
  editor.style.setProperty("--dot-x", offset(scrollX))
  editor.style.setProperty("--dot-y", offset(scrollY))
}
