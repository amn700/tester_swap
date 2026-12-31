import type { ReactNode } from "react"
import Link from "next/link"

type SiteNavLinkProps = {
  children: ReactNode
  href: string
  location: "header" | "footer"
}

const locationClasses = {
  header:
    "shrink-0 whitespace-nowrap rounded-full px-4 py-3 text-[#F4F4FA] transition-colors duration-200 hover:bg-white/[0.06] hover:text-[#45D6B5] max-[390px]:px-3 max-[390px]:text-[13px]",
  footer: "transition-colors duration-200 hover:text-[#45D6B5]",
}

export function SiteNavLink({ children, href, location }: SiteNavLinkProps) {
  return (
    <Link className={locationClasses[location]} href={href}>
      {children}
    </Link>
  )
}
