import { cn } from "cn"

import { Badge } from "./badge"

export type StatusTone = "waiting" | "active" | "done" | "off"

const TONE_STYLES: Record<StatusTone, string> = {
  waiting: "border-amber-500/50 text-amber-500",
  active: "border-primary/55 text-primary",
  done: "border-border text-foreground",
  off: "border-border text-muted-foreground",
}

export function StatusBadge({
  tone,
  className,
  children,
}: {
  tone: StatusTone
  className?: string
  children: React.ReactNode
}) {
  return (
    <Badge
      className={cn("h-6 bg-transparent px-2.5", TONE_STYLES[tone], className)}
    >
      {children}
    </Badge>
  )
}
