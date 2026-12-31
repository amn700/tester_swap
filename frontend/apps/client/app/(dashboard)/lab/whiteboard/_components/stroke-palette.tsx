import type { PalettePosition } from "../_hooks/use-stroke-palette"
import { PALETTE_ROWS } from "../_lib/palette"

export function StrokePalette({
  position,
  color,
  onSelect,
}: {
  position: PalettePosition
  color: string
  onSelect: (color: string) => void
}) {
  return (
    <div
      role="dialog"
      aria-label="Stroke color palette"
      className="whiteboard-palette-panel whiteboard-island"
      style={position}
    >
      {PALETTE_ROWS.map((row) => (
        <div
          key={row.label}
          className="grid grid-cols-[3.5rem_1fr] items-center gap-2"
        >
          <span className="text-xs text-muted-foreground">{row.label}</span>
          <div className="flex items-center justify-between gap-1">
            {row.swatches.map((swatch) => (
              <button
                key={swatch.label}
                type="button"
                aria-label={`${row.label} ${swatch.label}`}
                title={swatch.label}
                aria-pressed={color === swatch.color}
                onClick={() => onSelect(swatch.color)}
                className="whiteboard-swatch"
              >
                <span style={{ backgroundColor: swatch.color }} />
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
