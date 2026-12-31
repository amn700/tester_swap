"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ShieldCheckIcon, UserIcon, type Icon } from "@phosphor-icons/react"

import { cn } from "@/lib/utils"

const SETTINGS_PAGES: {
  href: string
  label: string
  hint: string
  icon: Icon
}[] = [
  {
    href: "/dashboard/settings",
    label: "Profile",
    hint: "Name, picture, bio and email",
    icon: UserIcon,
  },
  {
    href: "/dashboard/settings/security",
    label: "Password and security",
    hint: "Password and two-factor",
    icon: ShieldCheckIcon,
  },
]

export function SettingsNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="Settings" className="overflow-x-auto md:py-3">
      <ul className="flex md:flex-col">
        {SETTINGS_PAGES.map(({ href, label, hint, icon: PageIcon }) => {
          const isOpen = pathname === href
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={isOpen ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 border-b-2 border-transparent px-4 py-2.5 text-sm whitespace-nowrap outline-none hover:bg-muted/50 focus-visible:bg-muted/50 md:gap-3 md:border-b-0 md:border-l-2",
                  isOpen && "border-primary bg-muted"
                )}
              >
                <PageIcon
                  aria-hidden
                  className={cn(
                    "size-5 shrink-0",
                    isOpen ? "text-swap-mint" : "text-muted-foreground"
                  )}
                />
                <span className="grid min-w-0 gap-0.5">
                  <span className="font-medium">{label}</span>
                  <span
                    aria-hidden
                    className="hidden text-xs text-muted-foreground md:block"
                  >
                    {hint}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
