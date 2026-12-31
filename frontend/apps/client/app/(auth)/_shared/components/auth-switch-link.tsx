"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"

type AuthSwitchLinkProps = {
  href: "/signin" | "/signup"
  children: React.ReactNode
}

function SwitchLink({
  href,
  next,
  children,
}: AuthSwitchLinkProps & { next?: string | null }) {
  return (
    <Link
      href={next ? `${href}?next=${encodeURIComponent(next)}` : href}
      className="font-semibold text-primary underline"
    >
      {children}
    </Link>
  )
}

function SwitchLinkWithNext(props: AuthSwitchLinkProps) {
  return <SwitchLink {...props} next={useSearchParams().get("next")} />
}

export default function AuthSwitchLink(props: AuthSwitchLinkProps) {
  return (
    <Suspense fallback={<SwitchLink {...props} />}>
      <SwitchLinkWithNext {...props} />
    </Suspense>
  )
}
