import type { ReactNode } from "react"
import Link from "next/link"

type ButtonLinkProps = {
  children: ReactNode
  href: string
  variant?: "solid" | "outline"
  shape?: "rounded" | "pill"
  className?: string
}

const baseClasses =
  "inline-flex min-h-[42px] items-center justify-center border px-4 text-sm transition-[translate,scale,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_5px_16px_rgba(0,0,0,.18)] active:translate-y-0 active:scale-[.98] active:shadow-none"

const variants = {
  solid:
    "border-[#35B99A] bg-[#35B99A] text-[#171821] hover:border-[#2FA88C] hover:bg-[#2FA88C]",
  outline:
    "border-[rgba(244,244,250,.35)] bg-[rgba(23,24,33,.88)] text-[#F4F4FA] hover:border-[rgba(244,244,250,.55)] hover:bg-[rgba(244,244,250,.06)]",
}

const shapes = {
  rounded: "rounded-lg",
  pill: "rounded-full",
}

export function ButtonLink({
  children,
  href,
  variant = "solid",
  shape = "rounded",
  className = "",
}: ButtonLinkProps) {
  return (
    <Link
      className={`${baseClasses} ${shapes[shape]} ${variants[variant]} ${className}`}
      href={href}
    >
      {children}
    </Link>
  )
}
