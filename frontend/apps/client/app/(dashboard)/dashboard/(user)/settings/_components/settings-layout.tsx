import { cn } from "@/lib/utils"

export function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid gap-5 border-b px-4 py-6 last:border-b-0 md:px-6 @3xl:grid-cols-[15rem_minmax(0,1fr)] @3xl:gap-10"
    >
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className="text-base font-semibold">
          {title}
        </h2>
        {description && (
          <p className="max-w-prose text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

export function SettingsList({ children }: { children: React.ReactNode }) {
  return (
    <ul className="divide-y divide-border text-sm/relaxed *:py-4 *:first:pt-0 *:last:pb-0">
      {children}
    </ul>
  )
}

export function SettingRow({
  title,
  description,
  tone = "default",
  children,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  tone?: "default" | "danger"
  children?: React.ReactNode
}) {
  return (
    <li className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p
          className={cn("font-medium", tone === "danger" && "text-destructive")}
        >
          {title}
        </p>
        {description && (
          <div className="text-xs/relaxed wrap-anywhere text-muted-foreground">
            {description}
          </div>
        )}
      </div>
      {children && (
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      )}
    </li>
  )
}
