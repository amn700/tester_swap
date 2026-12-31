import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowRightIcon, } from "@phosphor-icons/react"
import { Badge } from "@workspace/ui/components/badge"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

import { initials } from "@/lib/format"

export function PageIntro({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-[11px] font-semibold tracking-[0.16em] text-[#16776e] uppercase">
          {eyebrow}
        </p>
        <h1 className="text-2xl font-semibold tracking-[-0.04em] text-foreground">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
      {action}
    </div>
  )
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 border border-destructive/30 bg-card p-5">
      <p className="text-sm">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>
    </div>
  )
}

export function Pager({
  page,
  totalPages,
  totalElements,
  noun,
  onPage,
}: {
  page: number
  totalPages: number
  totalElements: number
  noun: [string, string]
  onPage: (page: number) => void
}) {
  return (
    <nav aria-label={`${noun[1]} pages`} className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
      <span>
        {totalElements} {totalElements === 1 ? noun[0] : noun[1]}
        {totalPages > 1 && `, page ${page + 1} of ${totalPages}`}
      </span>
      {totalPages > 1 && (
        <span className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</Button>
          <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => onPage(page + 1)}>Next</Button>
        </span>
      )}
    </nav>
  )
}

export function Initials({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center bg-[#e9f5f2] font-semibold text-[#16776e] dark:bg-[#1e3430] dark:text-[#71c7b7] ${size === "lg" ? "size-14 text-base" : "size-9 text-xs"}`}
    >
      {initials(name)}
    </span>
  )
}

export function MetricCard({
  label,
  value,
  detail,
  icon,
  accent = "teal",
  href,
}: {
  label: string
  value: string | number
  detail: string
  icon: ReactNode
  accent?: "teal" | "coral" | "neutral"
  href?: string
}) {
  const accentClass =
    accent === "coral"
      ? "bg-[#fff1ed] text-[#be5e49] dark:bg-[#3b2622] dark:text-[#f29b84]"
      : accent === "neutral"
        ? "bg-muted text-muted-foreground"
        : "bg-[#e9f5f2] text-[#16776e] dark:bg-[#1e3430] dark:text-[#71c7b7]"

  return (
    <Card className="rounded-none shadow-none transition-colors hover:ring-foreground/20">
      <CardHeader className="grid-cols-[1fr_auto] items-start gap-3">
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <CardTitle className="mt-2 text-2xl font-semibold tabular-nums">
            {value}
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
        </div>
        <span
          className={`flex size-9 items-center justify-center ${accentClass}`}
        >
          {icon}
        </span>
      </CardHeader>
      {href && (
        <CardContent className="pt-0">
          <Link
            href={href}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#16776e] hover:underline"
          >
            View details <ArrowRightIcon />
          </Link>
        </CardContent>
      )}
    </Card>
  )
}

export function PanelHeading({
  title,
  description,
  href,
  linkLabel = "View all",
}: {
  title: string
  description?: string
  href?: string
  linkLabel?: string
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b px-4 py-4 md:px-5">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          {linkLabel}
          <ArrowRightIcon />
        </Link>
      )}
    </div>
  )
}

export function StatusPill({ status }: { status: string }) {
  const normalized = status.toLowerCase()
  const style =
    normalized === "active" ||
    normalized === "completed" ||
    normalized === "resolved" ||
    normalized === "successful"
      ? "border-[#16816f]/20 bg-[#eaf7f2] text-[#166b5d] dark:bg-[#18332e] dark:text-[#80d0bb]"
      : normalized === "live" ||
          normalized === "under review" ||
          normalized === "pending" ||
          normalized === "upcoming"
        ? "border-[#d88b37]/25 bg-[#fff6e9] text-[#9d651e] dark:bg-[#392b1b] dark:text-[#efbd70]"
        : normalized === "suspended" ||
            normalized === "cancelled" ||
            normalized === "dismissed" ||
            normalized === "unsuccessful"
          ? "border-[#c56a57]/20 bg-[#fff0ec] text-[#b34f3d] dark:bg-[#3a2521] dark:text-[#f39a87]"
          : "border-border bg-muted text-muted-foreground"
  return (
    <Badge variant="outline" className={`font-medium ${style}`}>
      {status}
    </Badge>
  )
}
