"use client"

import { useState } from "react"
import { SidebarTrigger } from "@workspace/ui/components/sidebar"
import { LogoMark, LogoWordmark } from "@workspace/ui/components/skillswap-logo"
import Link from "next/link"
import { cn } from "@/lib/utils"

export default function AppLogo() {
  const [showToggle, setShowToggle] = useState(false)

  return (
    <div
      className="group/sidebar-brand flex min-w-0 items-center gap-1.5"
      onPointerEnter={() => setShowToggle(true)}
      onPointerLeave={() => setShowToggle(false)}
    >
      <div className="relative grid size-8 shrink-0 place-items-center">
        <LogoMark
          className={cn(
            "h-6! w-auto! transition-opacity duration-150 group-data-[collapsible=icon]:h-5!",
            showToggle && "opacity-0"
          )}
        />
        <SidebarTrigger
          onClick={() => setShowToggle(false)}
          className={cn(
            "absolute inset-0 z-10 size-8 rounded-[var(--client-control-radius)] bg-sidebar transition-opacity duration-150 hover:bg-sidebar-accent active:not-aria-[haspopup]:translate-y-0",
            showToggle ? "opacity-100" : "pointer-events-none opacity-0",
            "focus-visible:pointer-events-auto focus-visible:opacity-100"
          )}
        />
      </div>
      <Link
        href="/dashboard"
        aria-label="SkillSwap dashboard home"
        className="min-w-0 rounded-sm group-data-[collapsible=icon]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <LogoWordmark className="h-6! w-auto! text-sidebar-foreground" />
      </Link>
    </div>
  )
}
