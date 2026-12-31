import type { Staff } from "@/components/auth-provider"

import type { MemberRow } from "./admin-api"

export function permissionsFor(staff: Staff | null, member: Pick<MemberRow, "id" | "role">) {
  const reachable =
    !!staff &&
    member.id !== staff.id &&
    member.role !== "ADMIN" &&
    (staff.role === "ADMIN" || member.role === "USER")
  const isAdmin = staff?.role === "ADMIN"
  return {
    canEdit: reachable,
    canSuspend: reachable,
    canChangeRole: reachable && isAdmin,
    canDelete: reachable && isAdmin,
  }
}
