"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  ArrowLeftIcon,
  PencilSimpleIcon,
  TrashIcon,
  UserCheckIcon,
  UserMinusIcon,
} from "@phosphor-icons/react"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { toast } from "@workspace/ui/components/sonner"

import { useAuth } from "@/components/auth-provider"
import { Initials, LoadError, PanelHeading, StatusPill } from "@/components/admin-ui"
import { useAdminQuery } from "@/hooks/use-admin-query"
import {
  changeRole,
  deleteMember,
  editMember,
  getMember,
  setSuspended,
  type Member,
  type MemberEdit,
} from "@/lib/admin-api"
import { describeError, formatDateTime, formatRole } from "@/lib/format"
import { permissionsFor } from "@/lib/permissions"

export function MemberProfile({ memberId }: { memberId: string }) {
  const { staff, accessToken } = useAuth()
  const router = useRouter()
  const { data: member, setData, error, reload } = useAdminQuery(
    (token, signal) => getMember(memberId, token, signal),
    memberId
  )
  const [isWorking, setIsWorking] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const back = (
    <Link href="/community/members" className={buttonVariants({ variant: "ghost", className: "w-fit px-0" })}>
      <ArrowLeftIcon />
      Back to members
    </Link>
  )

  if (error || !member) {
    return (
      <main className="flex flex-1 flex-col gap-5 bg-background p-4 pt-6 md:p-8 md:pt-7">
        {back}
        {error ? (
          <LoadError message={error} onRetry={reload} />
        ) : (
          <p role="status" className="text-sm text-muted-foreground">Loading member…</p>
        )}
      </main>
    )
  }

  const can = permissionsFor(staff, member)
  const suspended = member.status === "SUSPENDED"

  async function run(action: () => Promise<Member>, done: (updated: Member) => string) {
    setIsWorking(true)
    try {
      const updated = await action()
      setData(updated)
      toast.success(done(updated))
      return true
    } catch (caught) {
      toast.error(describeError(caught))
      return false
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-5 bg-background p-4 pt-6 md:p-8 md:pt-7">
      {back}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="flex items-start gap-4">
          <Initials name={member.displayName} size="lg" />
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.04em]">{member.displayName}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              @{member.username}, {member.email}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusPill status={suspended ? "Suspended" : "Active"} />
              <span className="text-xs text-muted-foreground">{formatRole(member.role)}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {can.canEdit && (
            <Button variant="outline" disabled={isWorking} onClick={() => setEditing(true)}>
              <PencilSimpleIcon />
              Edit profile
            </Button>
          )}
          {can.canSuspend && (
            <Button
              variant={suspended ? "outline" : "destructive"}
              disabled={isWorking}
              onClick={() =>
                void run(
                  () => setSuspended(member.id, !suspended, accessToken),
                  () =>
                    suspended
                      ? `Reactivated ${member.displayName}.`
                      : `Suspended ${member.displayName}. They lost access immediately.`
                )
              }
            >
              {suspended ? <UserCheckIcon /> : <UserMinusIcon />}
              {suspended ? "Reactivate account" : "Suspend account"}
            </Button>
          )}
        </div>
      </div>

      {!can.canSuspend && staff && (
        <p className="text-xs text-muted-foreground">
          {member.id === staff.id
            ? "This is your account: change it from the member app."
            : member.role === "ADMIN"
              ? "The administrator account can’t be changed here."
              : "Moderators can only act on regular members."}
        </p>
      )}

      <section className="grid items-start gap-4 xl:grid-cols-[1fr_0.8fr]">
        <Card className="rounded-none shadow-none">
          <PanelHeading title="Profile" description="What the member set in their own settings." />
          <CardContent className="p-4 md:p-5">
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <Detail label="First name" value={member.firstName} />
              <Detail label="Last name" value={member.lastName} />
              <Detail label="Time zone" value={member.timezone} />
              <Detail label="Email" value={member.emailVerified ? "Verified" : "Not verified"} />
              <div className="sm:col-span-2">
                <Detail label="Bio" value={member.bio} />
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="rounded-none shadow-none">
          <PanelHeading title="Account" />
          <CardContent className="space-y-4 p-4 md:p-5">
            <dl className="grid gap-y-4 text-sm">
              <Detail label="Joined" value={formatDateTime(member.createdAt)} />
              <Detail label="Last seen" value={member.lastSeen ? formatDateTime(member.lastSeen) : "Never"} />
              <Detail label="Two-factor sign-in" value={member.twoFactorEnabled ? "On" : "Off"} />
              {member.suspendedAt && <Detail label="Suspended since" value={formatDateTime(member.suspendedAt)} />}
            </dl>

            {can.canChangeRole && (
              <label className="flex flex-col gap-1.5 border-t pt-4 text-xs text-muted-foreground">
                Role
                <select
                  name="role"
                  value={member.role}
                  disabled={isWorking}
                  onChange={(event) => {
                    const role = event.target.value as "USER" | "MODERATOR"
                    void run(
                      () => changeRole(member.id, role, accessToken),
                      (updated) =>
                        `${updated.displayName} is now a ${formatRole(updated.role).toLowerCase()}. It applies within 15 minutes.`
                    )
                  }}
                  className="h-10 w-full max-w-xs border border-input bg-background px-3 text-sm text-foreground"
                >
                  <option value="USER">Member</option>
                  <option value="MODERATOR">Moderator</option>
                </select>
              </label>
            )}

            {can.canDelete && (
              <div className="border-t pt-4">
                <Button variant="ghost" className="text-destructive" disabled={isWorking} onClick={() => setDeleting(true)}>
                  <TrashIcon />
                  Delete account
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {editing && (
        <EditDialog
          member={member}
          onClose={() => setEditing(false)}
          onSave={async (edit) => {
            const saved = await run(() => editMember(member.id, edit, accessToken), () => "Profile saved.")
            if (saved) setEditing(false)
          }}
          isSaving={isWorking}
        />
      )}

      <Dialog open={deleting} onOpenChange={(open) => !isWorking && setDeleting(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {member.displayName}?</DialogTitle>
            <DialogDescription>
              Their account goes for good, and with it their lessons, calendar,
              bookings and messages, and the reviews they wrote and received.
              Others’ ratings change too. Suspending is the reversible option.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={isWorking} onClick={() => setDeleting(false)}>
              Keep account
            </Button>
            <Button
              variant="destructive"
              disabled={isWorking}
              onClick={() => {
                setIsWorking(true)
                deleteMember(member.id, accessToken)
                  .then(() => {
                    toast.success(`Deleted ${member.displayName}.`)
                    router.replace("/community/members")
                  })
                  .catch((caught: unknown) => {
                    toast.error(describeError(caught))
                    setIsWorking(false)
                  })
              }}
            >
              {isWorking ? "Deleting…" : "Delete account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={`mt-1 whitespace-pre-wrap break-words ${value ? "" : "text-muted-foreground"}`}>
        {value || "Not set"}
      </dd>
    </div>
  )
}

function EditDialog({
  member,
  onClose,
  onSave,
  isSaving,
}: {
  member: Member
  onClose: () => void
  onSave: (edit: MemberEdit) => Promise<void>
  isSaving: boolean
}) {
  const [edit, setEdit] = useState<MemberEdit>({
    displayName: member.displayName,
    firstName: member.firstName,
    lastName: member.lastName,
    bio: member.bio,
    timezone: member.timezone,
    avatarUrl: member.avatarUrl,
  })
  const field = (key: keyof MemberEdit) => ({
    value: edit[key] ?? "",
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setEdit((current) => ({ ...current, [key]: event.target.value || null })),
  })

  return (
    <Dialog open onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {member.displayName}</DialogTitle>
          <DialogDescription>Changes show on their profile right away.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            void onSave({ ...edit, displayName: edit.displayName?.trim() || member.displayName })
          }}
        >
          <label className="grid gap-1 text-xs text-muted-foreground">
            Display name
            <Input required {...field("displayName")} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs text-muted-foreground">
              First name
              <Input {...field("firstName")} />
            </label>
            <label className="grid gap-1 text-xs text-muted-foreground">
              Last name
              <Input {...field("lastName")} />
            </label>
          </div>
          <label className="grid gap-1 text-xs text-muted-foreground">
            Time zone
            <Input placeholder="Europe/Paris" {...field("timezone")} />
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            Bio
            <textarea
              rows={4}
              className="w-full border border-input bg-background px-3 py-2 text-sm text-foreground"
              {...field("bio")}
            />
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSaving} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving…" : "Save profile"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
