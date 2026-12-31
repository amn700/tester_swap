import type { CSSProperties, RefObject } from "react"
import { REMOTE_CURSOR_COLOR } from "../_hooks/use-canvas-cursor"

export function RemoteCursor({
  ref,
}: {
  ref: RefObject<HTMLDivElement | null>
}) {
  return (
    <div
      ref={ref}
      hidden
      aria-hidden
      className="whiteboard-remote-cursor"
      style={{ "--cursor-color": REMOTE_CURSOR_COLOR } as CSSProperties}
    >
      <svg width="20" height="20" viewBox="-0.5 -0.5 16 16" fill="none">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M13.24 5.168c.988.401.912 1.824-.112 2.119l-5.17 1.485-2.36 4.833c-.468.958-1.882.785-2.106-.257L1.086 2.124A1.122 1.122 0 0 1 2.606.85z"
          fill="var(--cursor-color)"
          stroke="#ffffff"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
      </svg>
      <span data-cursor-label />
    </div>
  )
}
