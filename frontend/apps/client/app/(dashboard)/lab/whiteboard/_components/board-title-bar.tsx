import { TrashIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"

export function BoardTitleBar({
  title,
  viewMode,
  onRename,
  onClear,
}: {
  title: string
  viewMode: boolean
  onRename: (title: string) => void
  onClear: () => void
}) {
  return (
    <div className="whiteboard-title-bar whiteboard-island">
      <input
        name="board-title"
        value={title}
        readOnly={viewMode}
        onChange={(event) => onRename(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur()
        }}
        onBlur={(event) => {
          event.currentTarget.scrollLeft = 0
        }}
        aria-label="Board title"
        maxLength={80}
        title={title}
        spellCheck={false}
        className="whiteboard-title-input"
      />
      {!viewMode && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                aria-label="Clear canvas"
                aria-haspopup="dialog"
                onClick={onClear}
                className="whiteboard-clear-button"
              >
                <TrashIcon />
              </Button>
            }
          />
          <TooltipContent side="bottom">Clear canvas</TooltipContent>
        </Tooltip>
      )}
    </div>
  )
}
