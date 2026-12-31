"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ListIcon } from "@phosphor-icons/react"
import { SidebarInset, SidebarTrigger } from "@workspace/ui/components/sidebar"
import { Logo } from "@workspace/ui/components/skillswap-logo"

import { AppSidebar } from "@/components/app-sidebar"
import { useAuth } from "@/components/auth-provider"

export function AdminPageLayout({ children }: { children: React.ReactNode }) {
  const { staff, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isLoading && !staff) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    }
  }, [isLoading, staff, router, pathname])

  if (!staff) {
    return (
      <main className="flex min-h-svh flex-1 items-center justify-center bg-background">
        <p role="status" className="text-sm text-muted-foreground">
          {isLoading ? "Checking your session…" : "Taking you to sign in…"}
        </p>
      </main>
    )
  }

  return (
    <>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3 md:hidden">
          <SidebarTrigger aria-label="Open menu" className="-ml-1 size-11">
            <ListIcon className="size-6" />
          </SidebarTrigger>
          <Logo className="text-lg" />
        </header>
        {children}
      </SidebarInset>
    </>
  )
}
