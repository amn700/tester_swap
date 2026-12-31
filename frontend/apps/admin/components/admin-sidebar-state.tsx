"use client"

import { useCallback, useEffect, useState, type ReactNode } from "react"
import { SidebarProvider } from "@workspace/ui/components/sidebar"

const SIDEBAR_COOKIE_NAME = "admin_sidebar_state"
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7

export function AdminSidebarState({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const cookie = document.cookie
      .split("; ")
      .find((value) => value.startsWith(`${SIDEBAR_COOKIE_NAME}=`))

    if (cookie) {
      setOpen(cookie.slice(SIDEBAR_COOKIE_NAME.length + 1) === "true")
    }
  }, [])

  const setSidebarOpen = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen)
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${nextOpen}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}; samesite=lax`
  }, [])

  return (
    <SidebarProvider
      open={open}
      onOpenChange={setSidebarOpen}
      defaultOpen={false}
    >
      {children}
    </SidebarProvider>
  )
}
