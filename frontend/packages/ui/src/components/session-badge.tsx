import { cn } from "cn"

import { Badge } from "./badge"

export type SessionKind = "teaching" | "learning"

const KIND_STYLES: Record<SessionKind, string> = {
  teaching: "border-teaching/55 text-teaching",
  learning: "border-learning/55 text-learning",
}

export function SessionBadge({
  kind,
  className,
}: {
  kind: SessionKind
  className?: string
}) {
  return (
    <Badge
      className={cn("h-6 bg-transparent px-2.5", KIND_STYLES[kind], className)}
    >
      {kind === "teaching" ? "Teaching" : "Learning"}
    </Badge>
  )
}
