"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { LEGAL_LINKS } from "@/lib/legal-links"
import { cn } from "@/lib/utils"

export function LegalNav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Terms, privacy and rules"
      className="flex flex-wrap gap-x-6 gap-y-2 text-sm"
    >
      {LEGAL_LINKS.map(({ href, label }) => {
        const isCurrent = pathname === href
        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "underline-offset-8 transition-colors hover:text-foreground",
              isCurrent
                ? "font-medium text-foreground underline decoration-primary decoration-2"
                : "text-muted-foreground"
            )}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
