"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ChartPieIcon,
  GraduationCapIcon,
  SignOutIcon,
  ShieldWarningIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import { LogoMark, LogoWordmark } from "@workspace/ui/components/skillswap-logo"
import { useAuth } from "@/components/auth-provider"
import { formatRole, initials } from "@/lib/format"

const workspaceLinks = [
  { label: "Overview", href: "/dashboard", icon: ChartPieIcon },
  { label: "Members", href: "/community/members", icon: UsersThreeIcon },
  { label: "Categories", href: "/marketplace/categories", icon: GraduationCapIcon },
  { label: "Reports", href: "/community/reports", icon: ShieldWarningIcon },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  const router = useRouter()
  const { staff, logout } = useAuth()
  const { setOpenMobile } = useSidebar()
  const platformName = "SkillSwap"

  useEffect(() => {
    setOpenMobile(false)
  }, [pathname, setOpenMobile])

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3 group-data-[collapsible=icon]:px-2">
        <div className="group/sidebar-brand relative min-w-0">
          <SidebarMenu className="p-0">
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                tooltip="SkillSwap admin"
                render={
                  <Link
                    href="/dashboard"
                    aria-label={`${platformName} admin`}
                  />
                }
                className="gap-1.5 rounded-none px-1 group-data-[collapsible=icon]:justify-center hover:bg-transparent active:bg-transparent"
              >
                <LogoMark className="h-6! w-auto! transition-opacity duration-150 ease-out group-hover/sidebar-brand:opacity-0 group-data-[collapsible=icon]:h-5!" />
                <span className="flex min-w-0 items-center gap-2 group-data-[collapsible=icon]:hidden">
                  {platformName === "SkillSwap" ? (
                    <LogoWordmark className="h-6! w-auto!" />
                  ) : (
                    <span className="truncate text-base font-bold tracking-tight">
                      {platformName}
                    </span>
                  )}
                  <span className="mt-0.5 text-[9px] font-semibold tracking-[0.16em] text-sidebar-foreground/55">
                    ADMIN
                  </span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <SidebarTrigger className="absolute top-1/2 left-0 z-10 size-8 -translate-y-1/2 rounded-md opacity-0 transition-[opacity,transform,background-color] duration-150 ease-out group-hover/sidebar-brand:opacity-100 hover:bg-sidebar-accent focus-visible:opacity-100 active:not-aria-[haspopup]:-translate-y-1/2" />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenu>
            {workspaceLinks.map(({ label, href, icon: Icon }) => {
              const isActive =
                href === "/dashboard"
                  ? pathname === href
                  : pathname === href || pathname.startsWith(`${href}/`)
              return (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    isActive={isActive}
                    tooltip={label}
                    render={<Link href={href} />}
                    className="text-[15px]"
                  >
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarGroup className="p-0">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip={`${staff?.displayName ?? ""}, ${formatRole(staff?.role ?? "")}`}
                className="text-[15px]"
                render={<div />}
              >
                <span className="flex size-6 shrink-0 items-center justify-center bg-[#f8e5dd] text-[10px] font-semibold text-[#9c513f]">
                  {initials(staff?.displayName ?? "")}
                </span>
                <span className="min-w-0">
                  <span className="block truncate">{staff?.displayName}</span>
                  <span className="block truncate text-[11px] text-sidebar-foreground/60">
                    {formatRole(staff?.role ?? "")}
                  </span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Sign out"
                className="text-[15px]"
                onClick={() => {
                  void logout().finally(() => router.replace("/login"))
                }}
              >
                <SignOutIcon />
                <span>Sign out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
