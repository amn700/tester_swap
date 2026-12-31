import Link from "next/link"
import { Button } from "@workspace/ui/components/button"

const TABS = [
  { view: "lessons", label: "Lessons", href: "/dashboard/discover" },
  { view: "people", label: "People", href: "/dashboard/discover?view=people" },
] as const

export function DiscoverTabs({ view }: { view: "lessons" | "people" }) {
  return (
    <nav
      aria-label="What to discover"
      className="flex w-fit gap-1 rounded-lg bg-muted p-1"
    >
      {TABS.map((tab) => (
        <Button
          key={tab.view}
          variant={tab.view === view ? "default" : "ghost"}
          nativeButton={false}
          aria-current={tab.view === view ? "page" : undefined}
          className="px-4"
          render={<Link href={tab.href}>{tab.label}</Link>}
        />
      ))}
    </nav>
  )
}
