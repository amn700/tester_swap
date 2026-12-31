import "../../_components/zod-config"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import { z } from "zod"

const MAX_WIRE_BYTES = 7_500
const MAX_ELEMENT_PARTS = 64
const MAX_PENDING_TRANSFERS = 20
const CANVAS_STORAGE_KEY = "skillswap:lab-canvas:"
export const MAX_TITLE_LENGTH = 80

export const CANVAS_SYNC_REQUEST = "canvas-sync-request"

const ELEMENT_TYPES = [
  "arrow",
  "diamond",
  "ellipse",
  "embeddable",
  "frame",
  "freedraw",
  "iframe",
  "line",
  "rectangle",
  "text",
] as const
const SHAREABLE_TYPES = new Set<string>(ELEMENT_TYPES)

const elementSchema = z.looseObject({
  id: z.string(),
  type: z.enum(ELEMENT_TYPES),
  version: z.number(),
  versionNonce: z.number(),
  isDeleted: z.boolean(),
  x: z.number(),
  y: z.number(),
})

const pointerSchema = z.object({
  x: z.number(),
  y: z.number(),
  tool: z.enum(["pointer", "laser"]),
})

const canvasElementsSchema = z.object({
  type: z.literal("elements"),
  elements: z.array(z.unknown()),
})

const boardTitleSchema = z.object({
  title: z.string().max(MAX_TITLE_LENGTH),
  titleRevision: z.int().nonnegative(),
})

const boardSettingsSchema = boardTitleSchema.extend({
  backgroundMode: z.enum(["plain", "dotted", "grid"]),
})

const storedCanvasSchema = canvasElementsSchema.extend({
  settings: boardSettingsSchema.optional().catch(undefined),
})

const canvasMessageSchema = z.union([
  canvasElementsSchema,
  boardTitleSchema.extend({ type: z.literal("title") }),
  z.object({
    type: z.literal("element-part"),
    id: z.string(),
    index: z.int().nonnegative(),
    total: z.int().min(1).max(MAX_ELEMENT_PARTS),
    part: z.string(),
  }),
  z.object({
    type: z.literal("pointer"),
    pointer: pointerSchema,
    button: z.enum(["up", "down"]),
  }),
  z.object({ type: z.literal("pointer"), pointer: z.null() }),
  z.object({ type: z.literal(CANVAS_SYNC_REQUEST) }),
])

export type BoardTitle = z.infer<typeof boardTitleSchema>
export type BoardSettings = z.infer<typeof boardSettingsSchema>
export type BackgroundMode = BoardSettings["backgroundMode"]
export type StoredCanvas = {
  elements: ExcalidrawElement[]
  settings?: BoardSettings
}
export type CanvasPointerPosition = z.infer<typeof pointerSchema>
export type CanvasMessage = z.infer<typeof canvasMessageSchema>
export type CanvasElementPart = Extract<CanvasMessage, { type: "element-part" }>

export function parseCanvasMessage(value: unknown): CanvasMessage | null {
  return canvasMessageSchema.safeParse(value).data ?? null
}

export function parseCanvasElements(
  values: readonly unknown[]
): ExcalidrawElement[] {
  return values.filter(
    (value): value is ExcalidrawElement =>
      elementSchema.safeParse(value).success
  )
}

export function isShareableElement(element: ExcalidrawElement) {
  return SHAREABLE_TYPES.has(element.type)
}

export function elementVersionKey(element: ExcalidrawElement) {
  return `${element.version}:${element.versionNonce}`
}

export function isNewerTitle(incoming: BoardTitle, current: BoardTitle) {
  return incoming.titleRevision === current.titleRevision
    ? incoming.title > current.title
    : incoming.titleRevision > current.titleRevision
}

export function loadCanvasFromStorage(bookingId: string): StoredCanvas {
  if (typeof window === "undefined") return { elements: [] }

  try {
    const stored = window.localStorage.getItem(
      `${CANVAS_STORAGE_KEY}${bookingId}`
    )
    if (!stored) return { elements: [] }
    const canvas = storedCanvasSchema.safeParse(JSON.parse(stored))
    if (!canvas.success) return { elements: [] }
    return {
      elements: parseCanvasElements(canvas.data.elements),
      settings: canvas.data.settings,
    }
  } catch {
    return { elements: [] }
  }
}

export function saveCanvasToStorage(
  bookingId: string,
  elements: readonly ExcalidrawElement[],
  settings: BoardSettings
) {
  if (typeof window === "undefined") return

  try {
    window.localStorage.setItem(
      `${CANVAS_STORAGE_KEY}${bookingId}`,
      JSON.stringify({ type: "elements", elements, settings })
    )
  } catch {}
}

const encoder = new TextEncoder()

function wireBytes(value: string) {
  return encoder.encode(JSON.stringify(value)).length
}

function splitForWire(value: string, maxBytes: number) {
  const parts: string[] = []
  let start = 0
  while (start < value.length) {
    let length = Math.min(maxBytes, value.length - start)
    let part = value.slice(start, start + length)
    while (wireBytes(JSON.stringify(part)) > maxBytes) {
      length = Math.floor(length * 0.75)
      part = value.slice(start, start + length)
    }
    parts.push(part)
    start += length
  }
  return parts
}

export function serializeCanvasChanges(elements: readonly ExcalidrawElement[]) {
  const messages: string[] = []
  const maxBatchBytes = MAX_WIRE_BYTES - 100
  let batch: string[] = []
  let batchBytes = 0
  let tooLarge = 0

  const flushBatch = () => {
    if (batch.length === 0) return
    messages.push(`{"type":"elements","elements":[${batch.join(",")}]}`)
    batch = []
    batchBytes = 0
  }

  for (const element of elements) {
    if (!isShareableElement(element)) continue

    const encoded = JSON.stringify(element)
    const bytes = wireBytes(encoded)
    if (bytes <= maxBatchBytes) {
      if (batchBytes + bytes > maxBatchBytes) flushBatch()
      batch.push(encoded)
      batchBytes += bytes
      continue
    }

    const parts = splitForWire(encoded, MAX_WIRE_BYTES - 300)
    if (parts.length > MAX_ELEMENT_PARTS) {
      tooLarge += 1
      continue
    }
    const id = `${element.id}:${elementVersionKey(element)}`
    parts.forEach((part, index) => {
      messages.push(
        JSON.stringify({
          type: "element-part",
          id,
          index,
          total: parts.length,
          part,
        })
      )
    })
  }

  flushBatch()
  return { messages, tooLarge }
}

export function createElementAssembler() {
  const transfers = new Map<string, Map<number, string>>()

  return ({
    id,
    index,
    total,
    part,
  }: CanvasElementPart): ExcalidrawElement[] => {
    if (index >= total) return []

    let parts = transfers.get(id)
    if (!parts) {
      if (transfers.size >= MAX_PENDING_TRANSFERS) {
        const oldest = transfers.keys().next().value
        if (oldest !== undefined) transfers.delete(oldest)
      }
      parts = new Map()
      transfers.set(id, parts)
    }
    parts.set(index, part)
    if (parts.size < total) return []

    transfers.delete(id)
    let encoded = ""
    for (let i = 0; i < total; i += 1) encoded += parts.get(i) ?? ""
    try {
      return parseCanvasElements([JSON.parse(encoded)])
    } catch {
      return []
    }
  }
}

export function sortCanvasElements(elements: readonly ExcalidrawElement[]) {
  return [...elements].sort((a, b) => {
    const left = a.index ?? ""
    const right = b.index ?? ""
    if (left !== right) return left < right ? -1 : 1
    return a.id < b.id ? -1 : 1
  })
}

export function mergeCanvasElements(
  elementsById: Map<string, ExcalidrawElement>,
  incoming: readonly ExcalidrawElement[]
) {
  let changed = false

  for (const element of incoming) {
    const existing = elementsById.get(element.id)
    if (
      existing &&
      (existing.version > element.version ||
        (existing.version === element.version &&
          existing.versionNonce <= element.versionNonce))
    ) {
      continue
    }

    elementsById.set(element.id, element)
    changed = true
  }

  return changed
}
