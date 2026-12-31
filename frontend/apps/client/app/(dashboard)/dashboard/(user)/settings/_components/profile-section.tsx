"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { toast } from "@workspace/ui/components/sonner"

import { useAuth } from "@/components/auth-provider"
import {
  DISPLAY_NAME_MAX,
  updateProfile,
  type CurrentUser,
} from "@/lib/user-api"

import { errorMessage } from "./error-message"
import { ProfilePicture } from "./profile-picture"
import { TimezonePicker } from "./timezone-picker"

const toDraft = (user: CurrentUser) => ({
  displayName: user.displayName,
  bio: user.bio ?? "",
  timezone: user.timezone ?? "",
  firstName: user.firstName ?? "",
  lastName: user.lastName ?? "",
})

type Draft = ReturnType<typeof toDraft>

function FieldGroup({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: React.ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-5 border-b pb-8 last:border-b-0 last:pb-0 sm:grid-cols-2"
    >
      <h2 id={id} className="text-base font-semibold sm:col-span-2">
        {title}
      </h2>
      {children}
    </section>
  )
}

function FixedValue({ label, value }: { label: string; value: string }) {
  return (
    <dl className="flex min-w-0 flex-col gap-1.5">
      <dt className="text-xs font-medium">{label}</dt>
      <dd className="flex min-h-8 items-center text-sm wrap-anywhere text-muted-foreground">
        {value}
      </dd>
    </dl>
  )
}

export function ProfileSection({
  user,
  accessToken,
}: {
  user: CurrentUser
  accessToken: string
}) {
  const { updateCurrentUser } = useAuth()
  const [draft, setDraft] = useState(() => toDraft(user))
  const [resets, setResets] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const saved = toDraft(user)
  const isChanged = (Object.keys(saved) as (keyof Draft)[]).some(
    (field) => draft[field].trim() !== saved[field].trim()
  )

  const edit = (change: Partial<Draft>) =>
    setDraft((current) => ({ ...current, ...change }))

  function discard() {
    setDraft(saved)
    setResets((count) => count + 1)
    setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isChanged || saving) return
    setError(null)
    setSaving(true)
    try {
      const updated = await updateProfile(
        {
          displayName: draft.displayName.trim() || user.displayName,
          firstName: draft.firstName.trim() || null,
          lastName: draft.lastName.trim() || null,
          bio: draft.bio.trim() || null,
          avatarUrl: user.avatarUrl,
          timezone: draft.timezone || null,
        },
        accessToken
      )
      updateCurrentUser(updated)
      toast.success("Profile saved.")
    } catch (submitError) {
      setError(
        errorMessage(submitError, "Couldn't save your profile. Try again.")
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <div className="grid flex-1 content-start gap-8 px-4 py-6 md:px-6 @3xl:grid-cols-[15rem_minmax(0,1fr)] @3xl:gap-10">
        <ProfilePicture user={user} accessToken={accessToken} />

        <div className="flex min-w-0 flex-col gap-8">
          <FieldGroup id="public-fields" title="Everyone sees this">
            <Field className="gap-1.5">
              <FieldLabel htmlFor="displayName">Display name</FieldLabel>
              <Input
                id="displayName"
                value={draft.displayName}
                maxLength={DISPLAY_NAME_MAX}
                required
                aria-describedby="displayName-count"
                onChange={(event) => edit({ displayName: event.target.value })}
              />
              <FieldDescription id="displayName-count">
                {draft.displayName.length} of {DISPLAY_NAME_MAX} characters
              </FieldDescription>
            </Field>
            <FixedValue label="Username" value={`@${user.username}`} />

            <Field className="gap-1.5 sm:col-span-2">
              <FieldLabel htmlFor="bio">Bio</FieldLabel>
              <textarea
                id="bio"
                rows={4}
                value={draft.bio}
                maxLength={2000}
                placeholder="What you teach, what you want to learn, and how you like to work."
                onChange={(event) => edit({ bio: event.target.value })}
                className="w-full min-w-0 resize-y rounded-(--client-control-radius) border border-input bg-input/30 px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
              />
            </Field>

            <Field className="gap-1.5 sm:col-span-2">
              <FieldLabel htmlFor="timezone">Time zone</FieldLabel>
              <TimezonePicker
                key={resets}
                id="timezone"
                name="timezone"
                defaultValue={user.timezone}
                onChange={(timezone) => edit({ timezone: timezone ?? "" })}
              />
              <FieldDescription>
                Lets learners see what time it is for you.
              </FieldDescription>
            </Field>
          </FieldGroup>

          <FieldGroup id="private-fields" title="Only you see this">
            <Field className="gap-1.5">
              <FieldLabel htmlFor="firstName">First name</FieldLabel>
              <Input
                id="firstName"
                value={draft.firstName}
                maxLength={50}
                autoComplete="given-name"
                onChange={(event) => edit({ firstName: event.target.value })}
              />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="lastName">Last name</FieldLabel>
              <Input
                id="lastName"
                value={draft.lastName}
                maxLength={50}
                autoComplete="family-name"
                onChange={(event) => edit({ lastName: event.target.value })}
              />
            </Field>
            <div className="sm:col-span-2">
              <FixedValue label="Email" value={user.email} />
            </div>
          </FieldGroup>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 flex min-h-14 flex-wrap items-center justify-end gap-2 border-t bg-card px-4 py-3 md:px-6">
        {error ? (
          <FieldError className="mr-auto">{error}</FieldError>
        ) : (
          <p role="status" className="mr-auto text-sm text-muted-foreground">
            {isChanged && "Unsaved changes"}
          </p>
        )}
        {isChanged && (
          <Button
            type="button"
            variant="ghost"
            disabled={saving}
            onClick={discard}
          >
            Discard
          </Button>
        )}
        <Button type="submit" disabled={!isChanged || saving}>
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  )
}
