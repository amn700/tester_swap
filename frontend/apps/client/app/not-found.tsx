import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"

import { StatusScreen } from "./_components/status/status-screen"

export const metadata: Metadata = {
  title: "Page not found · SkillSwap",
}

export default function NotFound() {
  return (
    <StatusScreen
      eyebrow="404"
      title="This page doesn’t exist"
      description="The link may be broken, or the page may have moved. Check the address, or head back to somewhere familiar."
    >
      <Button nativeButton={false} render={<Link href="/dashboard" />}>
        Go to your dashboard
      </Button>
      <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
        Home page
      </Button>
    </StatusScreen>
  )
}
