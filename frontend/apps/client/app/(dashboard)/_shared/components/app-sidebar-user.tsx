"use client"

import {
  CaretUpDownIcon,
  GearIcon,
  SignOutIcon,
  UserIcon,
} from "@phosphor-icons/react"
import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import { PRESENCE_LABELS } from "@/lib/presence"

import { useMyPresence } from "./my-presence"

export function NavUser({
  user,
}: {
  user: {
    id?: string
    name: string
    email: string
    avatarUrl?: string | null
  }
}) {
  const { isMobile } = useSidebar()
  const router = useRouter()
  const { logout } = useAuth()
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const presence = useMyPresence()

  async function handleLogout() {
    setLogoutError(null)
    try {
      await logout()
      router.replace("/signin")
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Could not revoke the server session."
      )
    }
  }

  return (
    <SidebarMenu className="m-0 p-0">
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="rounded-[var(--client-control-radius)] group-data-[collapsible=icon]:justify-center data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground data-[state=open]:hover:bg-sidebar-accent data-[state=open]:hover:text-sidebar-accent-foreground"
              >
                <UserAvatar
                  userId={user.id}
                  avatarUrl={user.avatarUrl}
                  status={presence}
                  className="group-data-[collapsible=icon]:size-6"
                />
                <span className="sr-only">
                  Your status: {PRESENCE_LABELS[presence]}
                </span>
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="truncate text-xs">{user.email}</span>
                </div>
                <CaretUpDownIcon className="ml-auto size-4 shrink-0 group-data-[collapsible=icon]:hidden" />
              </SidebarMenuButton>
            }
          />
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <UserAvatar
                    userId={user.id}
                    avatarUrl={user.avatarUrl}
                    status={presence}
                  />
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{user.name}</span>
                    <span className="truncate text-xs">{user.email}</span>
                    <span
                      className="truncate text-xs text-muted-foreground"
                      title={
                        presence === "away"
                          ? "Only you see Away. Friends see you as online while the app is open."
                          : undefined
                      }
                    >
                      {presence === "offline"
                        ? "Offline, reconnecting…"
                        : PRESENCE_LABELS[presence]}
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link href="/dashboard/profile" />}>
                <UserIcon />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/dashboard/settings" />}>
                <GearIcon />
                Settings
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={handleLogout}>
              <SignOutIcon />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      {logoutError && (
        <p role="alert" className="px-2 py-1 text-xs text-destructive">
          {logoutError}
        </p>
      )}
    </SidebarMenu>
  )
}
