declare global {
  interface Window {
    EXCALIDRAW_ASSET_PATH?: string | string[]
  }
}

const CDN_SOURCE = /,\s*url\(https:\/\/esm\.sh\/[^)]*\)(\s*format\([^)]*\))?/g

export function loadFontsLocally() {
  if (window.EXCALIDRAW_ASSET_PATH) return
  window.EXCALIDRAW_ASSET_PATH = "/lab/whiteboard/assets/"

  const NativeFontFace = window.FontFace
  window.FontFace = class extends NativeFontFace {
    constructor(
      family: string,
      source: string | BufferSource,
      descriptors?: FontFaceDescriptors
    ) {
      super(
        family,
        typeof source === "string" ? source.replace(CDN_SOURCE, "") : source,
        descriptors
      )
    }
  }
}
