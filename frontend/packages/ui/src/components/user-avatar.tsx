import BoringAvatar from "boring-avatars"
import { cn } from "cn"

import { Avatar, AvatarFallback, AvatarImage } from "./avatar"

export type PresenceStatus = "online" | "away" | "offline"

const STATUS_DOT: Record<PresenceStatus, string> = {
  online: "bg-primary",
  away: "bg-amber-500",
  offline: "border-2 border-muted-foreground/60 bg-background",
}

const DEFAULT_AVATAR_COLORS = [
  "#45d6b5",
  "#8b84ff",
  "#ff758f",
  "#72c6e8",
  "#b7b7c8",
]

export function UserAvatar({
  userId,
  src,
  size = "default",
  online = false,
  status,
  className,
}: {
  userId: string | null | undefined
  src?: string | null
  size?: "sm" | "default" | "lg"
  online?: boolean
  status?: PresenceStatus
  className?: string
}) {
  const shown = status ?? (online ? "online" : null)
  return (
    <Avatar size={size} aria-hidden className={cn("after:hidden", className)}>
      {src && <AvatarImage src={src} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback className="overflow-hidden">
        <BoringAvatar
          name={userId ?? ""}
          variant="beam"
          size="100%"
          colors={DEFAULT_AVATAR_COLORS}
        />
      </AvatarFallback>
      {shown && (
        <span
          data-status={shown}
          className={cn(
            "absolute right-0 bottom-0 z-10 size-1/4 min-h-2 min-w-2 rounded-full ring-2 ring-background",
            STATUS_DOT[shown]
          )}
        />
      )}
    </Avatar>
  )
}
