"use client"

import Link from "next/link"
import { ListIcon } from "@phosphor-icons/react"
import { SidebarTrigger } from "@workspace/ui/components/sidebar"
import { Logo } from "@workspace/ui/components/skillswap-logo"

import { NotificationBell } from "./notification-bell"

export function DashboardHeader() {
  return (
    <header className="flex h-16 shrink-0 items-center gap-2 px-4 max-md:sticky max-md:top-0 max-md:z-30 max-md:bg-background">
      <SidebarTrigger
        aria-label="Open menu"
        className="-ml-2 size-11 md:hidden"
      >
        <ListIcon className="size-6" />
      </SidebarTrigger>
      <Link
        href="/dashboard"
        aria-label="SkillSwap dashboard home"
        className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden"
      >
        <Logo className="text-xl" />
      </Link>
      <div className="ml-auto flex items-center gap-2">
        <NotificationBell />
      </div>
    </header>
  )
}
