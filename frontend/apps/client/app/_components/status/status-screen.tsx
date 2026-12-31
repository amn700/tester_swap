import Link from "next/link"
import { Logo } from "@workspace/ui/components/skillswap-logo"
import {
  StatusScreen as BaseStatusScreen,
  type StatusProps,
} from "@workspace/ui/components/status-screen"

export { StatusPanel } from "@workspace/ui/components/status-screen"

export function StatusScreen(props: StatusProps) {
  return (
    <BaseStatusScreen
      logo={
        <Link
          aria-label="SkillSwap home"
          className="w-fit rounded-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          href="/"
        >
          <Logo className="text-2xl" />
        </Link>
      }
      {...props}
    />
  )
}

export function LoadingScreen({
  title = "Loading SkillSwap…",
  description = "Getting everything ready for you.",
}: {
  title?: string
  description?: string
}) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <StatusScreen busy title={title} description={description} />
    </div>
  )
}

export function errorReference(error: unknown) {
  if (error instanceof Error && "digest" in error && error.digest) {
    return String(error.digest)
  }
  return null
}
