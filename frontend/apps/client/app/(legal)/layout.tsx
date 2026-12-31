import Link from "next/link"
import { Logo } from "@workspace/ui/components/skillswap-logo"

import { SiteFooter } from "../_components/landing/SiteFooter"
import { LegalNav } from "./_components/legal-nav"

export default function LegalLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border px-6 py-5">
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <Link
            href="/"
            aria-label="SkillSwap home"
            className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <Logo className="text-[22px]" />
          </Link>
          <LegalNav />
        </div>
      </header>
      <main className="flex-1 px-6 py-14 max-[700px]:py-10">{children}</main>
      <SiteFooter />
    </div>
  )
}
