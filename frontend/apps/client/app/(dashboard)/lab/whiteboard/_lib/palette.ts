const PALETTE = {
  black: "#1e1e1e",
  darkgrey: "#4a4d52",
  grey: "#8a8f98",
  lightgrey: "#c9ccd1",
  white: "#ffffff",
  red: "#e03131",
  orange: "#f08c00",
  yellow: "#e0a800",
  green: "#2f9e44",
  cyan: "#0b9fb3",
  blue: "#1971c2",
  violet: "#7c4dff",
  purple: "#9d2fd8",
  pink: "#e0408a",
} as const

type PaletteKey = keyof typeof PALETTE

export const DEFAULT_STROKE_COLOR = PALETTE.black

const NEUTRAL_KEYS = [
  "black",
  "darkgrey",
  "grey",
  "lightgrey",
  "white",
] as const

const HUE_KEYS = [
  "red",
  "orange",
  "yellow",
  "green",
  "cyan",
  "blue",
  "violet",
  "purple",
  "pink",
] as const

const COLOR_LABELS: Record<PaletteKey, string> = {
  black: "Black",
  darkgrey: "Dark grey",
  grey: "Grey",
  lightgrey: "Light grey",
  white: "White",
  red: "Red",
  orange: "Orange",
  yellow: "Yellow",
  green: "Green",
  cyan: "Cyan",
  blue: "Blue",
  violet: "Violet",
  purple: "Purple",
  pink: "Pink",
}

const SHADES = [
  { label: "Lightest", target: "#ffffff", amount: 0.76 },
  { label: "Light", target: "#ffffff", amount: 0.42 },
  { label: "Base", target: "#000000", amount: 0 },
  { label: "Dark", target: "#000000", amount: 0.18 },
  { label: "Darkest", target: "#000000", amount: 0.38 },
] as const

interface PaletteSwatch {
  label: string
  color: string
}

interface PaletteRow {
  label: string
  swatches: PaletteSwatch[]
}

function channels(hex: string) {
  return [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16)
  )
}

function mixColors(color: string, target: string, amount: number) {
  const targetChannels = channels(target)
  return `#${channels(color)
    .map((channel, index) =>
      Math.round(
        channel + ((targetChannels[index] ?? channel) - channel) * amount
      )
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`
}

function shadesFor(color: string): PaletteSwatch[] {
  return SHADES.map(({ label, target, amount }) => ({
    label,
    color: mixColors(color, target, amount),
  }))
}

export const PALETTE_ROWS: PaletteRow[] = [
  {
    label: "Neutrals",
    swatches: NEUTRAL_KEYS.map((key) => ({
      label: COLOR_LABELS[key],
      color: PALETTE[key],
    })),
  },
  ...HUE_KEYS.map((key) => ({
    label: COLOR_LABELS[key],
    swatches: shadesFor(PALETTE[key]),
  })),
]
