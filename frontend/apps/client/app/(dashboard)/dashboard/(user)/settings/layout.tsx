"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@workspace/ui/components/button"

import { useAuth } from "@/components/auth-provider"

import { SettingsNav } from "./_components/settings-nav"

export default function SettingsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { currentUser } = useAuth()
  const pathname = usePathname()

  return (
    <div className="flex h-[calc(100svh-5rem)] min-h-96 min-w-0 flex-none flex-col overflow-hidden rounded-xl border bg-card md:flex-row">
      <div className="flex shrink-0 flex-col border-b md:min-h-0 md:w-80 md:overflow-y-auto md:border-r md:border-b-0">
        <div className="flex shrink-0 items-center justify-between gap-2 p-4 md:border-b">
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/dashboard/profile">View profile</Link>}
          />
        </div>
        <SettingsNav />
      </div>

      <div
        key={pathname}
        className="@container flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto"
      >
        {currentUser ? (
          children
        ) : (
          <p role="status" className="m-auto p-6 text-sm text-muted-foreground">
            Loading your settings…
          </p>
        )}
      </div>
    </div>
  )
}
