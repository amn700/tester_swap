import { UserAvatar as BaseUserAvatar } from "@workspace/ui/components/user-avatar"

import { resolveAvatarUrl } from "@/lib/avatar-url"

export function UserAvatar({
  avatarUrl,
  ...props
}: Omit<React.ComponentProps<typeof BaseUserAvatar>, "src"> & {
  avatarUrl?: string | null
}) {
  return <BaseUserAvatar src={resolveAvatarUrl(avatarUrl)} {...props} />
}
