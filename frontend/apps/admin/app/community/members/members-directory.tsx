"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { MagnifyingGlassIcon, UserCheckIcon, UserMinusIcon } from "@phosphor-icons/react"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { toast } from "@workspace/ui/components/sonner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { useAuth } from "@/components/auth-provider"
import { Initials, LoadError, PageIntro, Pager, StatusPill } from "@/components/admin-ui"
import { useAdminQuery } from "@/hooks/use-admin-query"
import {
  listMembers,
  setSuspended,
  type AccountStatus,
  type MemberRow,
  type Role,
} from "@/lib/admin-api"
import { describeError, formatDate, formatDateTime, formatRole } from "@/lib/format"
import { permissionsFor } from "@/lib/permissions"

const PAGE_SIZE = 20
const TYPING_DELAY_MS = 300

export function MembersDirectory() {
  const { staff, accessToken } = useAuth()
  const [typed, setTyped] = useState("")
  const [query, setQuery] = useState("")
  const [role, setRole] = useState<Role | "">("")
  const [status, setStatus] = useState<AccountStatus | "">("")
  const [page, setPage] = useState(0)
  const [pendingId, setPendingId] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(typed.trim())
      setPage(0)
    }, TYPING_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [typed])

  const filters = { q: query, role, status, page, size: PAGE_SIZE }
  const { data, setData, error, isLoading, reload } = useAdminQuery(
    (token, signal) => listMembers(filters, token, signal),
    JSON.stringify(filters)
  )

  async function toggleSuspension(member: MemberRow) {
    const suspend = member.status === "ACTIVE"
    setPendingId(member.id)
    try {
      const updated = await setSuspended(member.id, suspend, accessToken)
      setData((current) =>
        current && {
          ...current,
          content: current.content.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)),
        }
      )
      toast.success(
        suspend
          ? `Suspended ${member.displayName}. They lost access immediately.`
          : `Reactivated ${member.displayName}.`
      )
    } catch (caught) {
      toast.error(describeError(caught))
    } finally {
      setPendingId(null)
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-5 bg-background p-4 pt-6 md:p-8 md:pt-7">
      <PageIntro
        eyebrow="Community"
        title="Members"
        description="Find any account by name, username or email, and suspend or reactivate it."
      />

      <Card className="rounded-none shadow-none">
        <CardContent className="space-y-4 p-4 md:p-5">
          <div role="search" className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                name="search"
                type="search"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                placeholder="Search name, username or email"
                aria-label="Search members by name, username or email"
                className="h-10 pl-9"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Role
              <select
                name="role"
                value={role}
                onChange={(event) => {
                  setRole(event.target.value as Role | "")
                  setPage(0)
                }}
                className="h-10 min-w-36 border border-input bg-background px-3 text-xs text-foreground"
              >
                <option value="">All roles</option>
                <option value="USER">Members</option>
                <option value="MODERATOR">Moderators</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Status
              <select
                name="status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as AccountStatus | "")
                  setPage(0)
                }}
                className="h-10 min-w-36 border border-input bg-background px-3 text-xs text-foreground"
              >
                <option value="">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </label>
          </div>

          {error ? (
            <LoadError message={error} onRetry={reload} />
          ) : !data ? (
            <p role="status" className="py-8 text-center text-sm text-muted-foreground">
              Loading members…
            </p>
          ) : (
            <div className={`space-y-4 transition-opacity ${isLoading ? "opacity-60" : ""}`} aria-busy={isLoading}>
              <div className="overflow-x-auto border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead>Last seen</TableHead>
                      <TableHead className="text-right">Account</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.content.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-40 text-center text-sm text-muted-foreground">
                          No members match this search.
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.content.map((member) => {
                        const can = permissionsFor(staff, member)
                        const suspended = member.status === "SUSPENDED"
                        return (
                          <TableRow key={member.id}>
                            <TableCell className="min-w-56">
                              <Link
                                href={`/community/members/${encodeURIComponent(member.id)}`}
                                className="group flex items-center gap-3"
                              >
                                <Initials name={member.displayName} />
                                <span className="min-w-0">
                                  <span className="block truncate text-xs font-semibold group-hover:text-[#16776e]">
                                    {member.displayName}
                                    {member.id === staff?.id && " (you)"}
                                  </span>
                                  <span className="block truncate text-[11px] text-muted-foreground">
                                    @{member.username}, {member.email}
                                  </span>
                                </span>
                              </Link>
                            </TableCell>
                            <TableCell className="text-xs">{formatRole(member.role)}</TableCell>
                            <TableCell>
                              <StatusPill status={suspended ? "Suspended" : "Active"} />
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {formatDate(member.createdAt)}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {member.lastSeen ? formatDateTime(member.lastSeen) : "Never"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1.5">
                                <Link
                                  href={`/community/members/${encodeURIComponent(member.id)}`}
                                  className={buttonVariants({ variant: "outline", size: "sm" })}
                                >
                                  Open
                                </Link>
                                {can.canSuspend && (
                                  <Button
                                    variant={suspended ? "outline" : "ghost"}
                                    size="sm"
                                    disabled={pendingId === member.id}
                                    onClick={() => void toggleSuspension(member)}
                                    aria-label={`${suspended ? "Reactivate" : "Suspend"} ${member.displayName}`}
                                  >
                                    {suspended ? <UserCheckIcon /> : <UserMinusIcon />}
                                    {suspended ? "Reactivate" : "Suspend"}
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
              <Pager
                page={data.page.number}
                totalPages={data.page.totalPages}
                totalElements={data.page.totalElements}
                noun={["member", "members"]}
                onPage={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
