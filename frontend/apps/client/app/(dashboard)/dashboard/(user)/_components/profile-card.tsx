import { Card, CardContent } from "@workspace/ui/components/card"

import { UserAvatar } from "@/components/user-avatar"
import type { PublicUser } from "@/lib/user-api"

export function ProfileCard({
  user,
  children,
}: {
  user: PublicUser
  children?: React.ReactNode
}) {
  return (
    <Card className="overflow-hidden border-primary/30 bg-gradient-to-br from-primary/15 via-card to-primary/5">
      <CardContent className="flex flex-wrap items-center gap-7 p-6">
        <UserAvatar
          userId={user.id}
          avatarUrl={user.avatarUrl}
          className="size-28 border-2 border-primary"
        />
        <div className="min-w-56 flex-1">
          <h2 className="text-4xl font-bold tracking-tight wrap-anywhere">
            {user.displayName || user.username}
          </h2>
          <p className="mt-1 text-muted-foreground">
            @{user.username}
            {user.timezone && `, ${user.timezone}`}
          </p>
          <p className="mt-3 wrap-anywhere whitespace-pre-wrap">
            {user.bio || "No bio yet."}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Member since{" "}
            {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
              new Date(user.createdAt)
            )}
          </p>
          {children && <div className="mt-4">{children}</div>}
        </div>
      </CardContent>
    </Card>
  )
}
