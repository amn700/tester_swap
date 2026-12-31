"use client"

import { useRef, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"

import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import { BACKEND_DEFAULT_AVATAR } from "@/lib/avatar-url"
import { removeAvatar, uploadAvatar, type CurrentUser } from "@/lib/user-api"

import { errorMessage } from "./error-message"

const AVATAR_TYPES = "image/jpeg,image/png,image/webp"
const AVATAR_MAX_BYTES = 2 * 1024 * 1024

function PictureButtons({
  user,
  accessToken,
}: {
  user: CurrentUser
  accessToken: string
}) {
  const { updateCurrentUser } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const hasPicture =
    !!user.avatarUrl && user.avatarUrl !== BACKEND_DEFAULT_AVATAR

  async function run(action: () => Promise<CurrentUser>, done: string) {
    setBusy(true)
    try {
      updateCurrentUser(await action())
      toast.success(done)
    } catch (error) {
      toast.error(
        errorMessage(error, "Couldn't change your picture. Try again.")
      )
    } finally {
      setBusy(false)
    }
  }

  function pick(file: File | undefined) {
    if (input.current) input.current.value = ""
    if (!file) return
    if (file.size > AVATAR_MAX_BYTES) {
      toast.error("That picture is over 2 MB. Pick a smaller one.")
      return
    }
    void run(() => uploadAvatar(file, accessToken), "Picture changed.")
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {busy ? "Saving…" : "Change picture"}
        </Button>
        {hasPicture && (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() =>
              run(() => removeAvatar(accessToken), "Picture removed.")
            }
          >
            Remove
          </Button>
        )}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        JPEG, PNG or WebP, up to 2 MB.
      </p>
      <input
        ref={input}
        type="file"
          name="avatar"
        accept={AVATAR_TYPES}
        className="sr-only"
        tabIndex={-1}
        aria-label="Upload a profile picture"
        onChange={(event) => pick(event.target.files?.[0])}
      />
    </div>
  )
}

export function ProfilePicture({
  user,
  accessToken,
}: {
  user: CurrentUser
  accessToken: string
}) {
  return (
    <section
      aria-label="Profile picture"
      className="flex flex-col items-center gap-4 self-start @3xl:sticky @3xl:top-6"
    >
      <UserAvatar
        userId={user.id}
        avatarUrl={user.avatarUrl}
        className="size-28 border-2 border-primary"
      />
      <PictureButtons user={user} accessToken={accessToken} />
    </section>
  )
}
