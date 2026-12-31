import {
  DotsNineIcon,
  GridFourIcon,
  SquareIcon,
  type Icon,
} from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import type { BackgroundMode } from "../_lib/whiteboard-sync"

const BACKGROUND_MODES: { mode: BackgroundMode; label: string; icon: Icon }[] =
  [
    { mode: "plain", label: "Plain", icon: SquareIcon },
    { mode: "dotted", label: "Dotted", icon: DotsNineIcon },
    { mode: "grid", label: "Grid", icon: GridFourIcon },
  ]

export function BackgroundModePicker({
  value,
  onChange,
}: {
  value: BackgroundMode
  onChange: (mode: BackgroundMode) => void
}) {
  return (
    <div
      role="group"
      aria-label="Canvas background"
      className="whiteboard-background-modes whiteboard-island"
    >
      {BACKGROUND_MODES.map(({ mode, label, icon: ModeIcon }) => (
        <Tooltip key={mode}>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                aria-label={`${label} background`}
                aria-pressed={value === mode}
                onClick={() => onChange(mode)}
              >
                <ModeIcon />
              </Button>
            }
          />
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}
