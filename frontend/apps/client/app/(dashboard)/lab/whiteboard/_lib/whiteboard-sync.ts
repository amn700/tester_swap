import "@/lib/zod-config"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import { z } from "zod"

const MAX_WIRE_BYTES = 7_500
const MAX_ELEMENT_PARTS = 64
const MAX_PENDING_TRANSFERS = 20
const CANVAS_STORAGE_KEY = "skillswap:lab-canvas:"
export const MAX_TITLE_LENGTH = 80

export const CANVAS_SYNC_REQUEST = "canvas-sync-request"

// No "iframe": Excalidraw runs the HTML inside it, so a pasted one could show a
// fake sign-in form on the other person's screen.
const ELEMENT_TYPES = [
  "arrow",
  "diamond",
  "ellipse",
  "embeddable",
  "frame",
  "freedraw",
  "line",
  "rectangle",
  "text",
] as const
const SHAREABLE_TYPES = new Set<string>(ELEMENT_TYPES)

// Excalidraw trusts what it is given: a missing point stops the board from
// loading, and a giant shape freezes the tab. The board is saved, so either one
// would come back on every reload.
const MAX_POSITION = 10_000_000
const MAX_SIZE = 100_000
const MAX_LINE_POINTS = 2_000
const MAX_LINE_LENGTH = 1_000_000

const position = z.number().min(-MAX_POSITION).max(MAX_POSITION)
const size = z.number().min(-MAX_SIZE).max(MAX_SIZE)

function isPoint(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    Math.abs(value[0]) <= MAX_SIZE &&
    Math.abs(value[1]) <= MAX_SIZE &&
    typeof value[0] === "number" &&
    typeof value[1] === "number"
  )
}

const pointsSchema = z.custom<[number, number][]>(
  (value) => Array.isArray(value) && value.every(isPoint)
)
const linePointsSchema = pointsSchema.refine((points) => {
  if (points.length > MAX_LINE_POINTS) return false
  let length = 0
  for (let i = 1; i < points.length; i += 1) {
    length += Math.hypot(
      points[i]![0] - points[i - 1]![0],
      points[i]![1] - points[i - 1]![1]
    )
  }
  return length <= MAX_LINE_LENGTH
})

const baseElementSchema = z.looseObject({
  id: z.string().min(1),
  version: z.number(),
  versionNonce: z.number(),
  index: z
    .string()
    .regex(/^[0-9A-Za-z]+$/)
    .nullish(),
  isDeleted: z.boolean(),
  x: position,
  y: position,
  width: size,
  height: size,
  angle: z.number(),
  strokeColor: z.string(),
  backgroundColor: z.string(),
  fillStyle: z.enum(["hachure", "cross-hatch", "solid", "zigzag"]),
  strokeStyle: z.enum(["solid", "dashed", "dotted"]),
  strokeWidth: z.number().min(0.5).max(100),
  roughness: z.number().min(0).max(10),
  opacity: z.number(),
  seed: z.number(),
  groupIds: z.array(z.string()),
  frameId: z.string().nullish(),
  roundness: z.looseObject({ type: z.number() }).nullish(),
  boundElements: z
    .array(z.looseObject({ id: z.string(), type: z.string() }))
    .nullish(),
  link: z.string().nullish(),
})

const bindingSchema = z
  .looseObject({
    elementId: z.string(),
    focus: z.number().nullish(),
    gap: z.number().nullish(),
    fixedPoint: z.tuple([z.number(), z.number()]).nullish(),
  })
  .nullish()

const lineFields = {
  points: linePointsSchema,
  startBinding: bindingSchema,
  endBinding: bindingSchema,
  startArrowhead: z.string().nullish(),
  endArrowhead: z.string().nullish(),
}

const elementSchema = z.discriminatedUnion("type", [
  baseElementSchema.extend({
    type: z.enum(["diamond", "ellipse", "embeddable", "rectangle"]),
  }),
  baseElementSchema.extend({
    type: z.literal("frame"),
    name: z.string().nullish(),
  }),
  baseElementSchema.extend({
    type: z.literal("freedraw"),
    points: pointsSchema,
    pressures: z.array(z.number()),
  }),
  baseElementSchema.extend({ type: z.literal("line"), ...lineFields }),
  baseElementSchema.extend({
    type: z.literal("arrow"),
    ...lineFields,
    fixedSegments: z
      .array(
        z.looseObject({
          index: z.number(),
          start: z.custom(isPoint),
          end: z.custom(isPoint),
        })
      )
      .nullish(),
  }),
  baseElementSchema
    .extend({
      type: z.literal("text"),
      text: z.string(),
      originalText: z.string(),
      fontSize: z.number().positive().max(10_000),
      fontFamily: z.number(),
      lineHeight: z.number().positive().max(100),
      textAlign: z.string(),
      verticalAlign: z.string(),
      containerId: z.string().nullish(),
    })
    .refine((element) => element.containerId !== element.id),
])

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
  return values.filter((value): value is ExcalidrawElement =>
    isSafeElement(value)
  )
}

export function isSafeElement(value: unknown) {
  return elementSchema.safeParse(value).success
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
