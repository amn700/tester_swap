"use client"

import { useState } from "react"
import { SidebarProvider } from "@workspace/ui/components/sidebar"

function wasLeftClosed() {
  return (
    typeof document !== "undefined" &&
    /(?:^|; )sidebar_state=false(?:;|$)/.test(document.cookie)
  )
}

export function AppSidebarProvider({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  const [defaultOpen] = useState(() => !wasLeftClosed())

  return (
    <SidebarProvider
      defaultOpen={defaultOpen}
      className={className}
      style={{ "--sidebar-width": "14rem" } as React.CSSProperties}
    >
      {children}
    </SidebarProvider>
  )
}
