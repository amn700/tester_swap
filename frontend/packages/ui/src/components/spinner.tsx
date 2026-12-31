import { cn } from "cn"

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-6 animate-spin rounded-full border-2 border-primary border-t-transparent motion-reduce:animate-none",
        className
      )}
    />
  )
}
