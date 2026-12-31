"use client"

import { useEffect } from "react"
import Link from "next/link"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import AppLogo from "./app-logo"
import { NavUser } from "./app-sidebar-user"
import { useCurrentPage } from "@/hooks/use-current-page"
import {
  dashboardFooterNavigation,
  dashboardNavigation,
  isCurrentDashboardPage,
  type DashboardNavItem,
} from "@/lib/dashboard-navigation"
import { cn } from "@/lib/utils"
import { useAuth } from "@/components/auth-provider"

import { useDirectMessages } from "./direct-messages-provider"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { pathname } = useCurrentPage()
  const { currentUser } = useAuth()
  const { setOpenMobile } = useSidebar()
  const { unread } = useDirectMessages()
  const unreadMessages = Object.values(unread).reduce(
    (total, count) => total + count,
    0
  )
  const user = {
    id: currentUser?.id,
    name:
      currentUser?.displayName || currentUser?.username || "SkillSwap member",
    email: currentUser?.email ?? "",
    avatarUrl: currentUser?.avatarUrl,
  }

  useEffect(() => {
    setOpenMobile(false)
  }, [pathname, setOpenMobile])

  const renderNavigationItem = (item: DashboardNavItem) => {
    const NavIcon = item.icon
    const active = isCurrentDashboardPage(pathname, item.href)
    const unreadCount = item.href === "/dashboard/friends" ? unreadMessages : 0

    return (
      <SidebarMenuItem
        key={item.href}
        data-tutorial={`nav:${item.href}`}
        className="relative select-none"
        draggable={false}
      >
        {active && (
          <span className="absolute top-1/2 -left-2 h-8 w-1 -translate-y-1/2 rounded-r bg-primary group-data-[collapsible=icon]:hidden" />
        )}
        <SidebarMenuButton
          size="lg"
          isActive={active}
          tooltip={item.label}
          render={<Link href={item.href} />}
          onClick={() => setOpenMobile(false)}
          className={cn(
            "rounded-[var(--client-control-radius)] group-data-[collapsible=icon]:justify-center",
            active &&
              "data-active:bg-primary/10 data-active:font-bold data-active:text-primary data-active:hover:bg-primary data-active:hover:text-white"
          )}
        >
          <NavIcon
            weight={active ? "fill" : "regular"}
            className="size-5! shrink-0"
          />
          <span className="text-sm group-data-[collapsible=icon]:hidden">
            {item.label}
          </span>
          {unreadCount > 0 && (
            <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:top-0.5 group-data-[collapsible=icon]:right-0.5">
              {unreadCount > 9 ? "9+" : unreadCount}
              <span className="sr-only"> unread messages</span>
            </span>
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <TooltipProvider>
        <SidebarHeader>
          <AppLogo />
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu className="gap-1 p-2">
            {dashboardNavigation.map(renderNavigationItem)}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu className="gap-1">
            {dashboardFooterNavigation.map(renderNavigationItem)}
          </SidebarMenu>
          <NavUser user={user} />
        </SidebarFooter>
      </TooltipProvider>
      <SidebarRail />
    </Sidebar>
  )
}
