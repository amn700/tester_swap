import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Logo } from "@workspace/ui/components/skillswap-logo"
import { StatusScreen } from "@workspace/ui/components/status-screen"

export const metadata: Metadata = {
  title: "Page not found · SkillSwap admin",
}

// Catches every address that has no page. A real 404 status would be logged as
// a console error.
export default function MissingPage() {
  return (
    <div className="w-full">
      <StatusScreen
        logo={<Logo className="text-2xl" />}
        eyebrow="404"
        title="This page doesn’t exist"
        description="The link may be broken, or the page may have moved."
      >
        <Button nativeButton={false} render={<Link href="/dashboard" />}>
          Go to the overview
        </Button>
      </StatusScreen>
    </div>
  )
}
