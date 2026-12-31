"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"

import {
  errorReference,
  StatusPanel,
} from "../../_components/status/status-screen"

export default function DashboardError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])
  const reference = errorReference(error)

  return (
    <StatusPanel
      eyebrow="Something broke"
      title="This page couldn’t load"
      description={
        <>
          It may be a hiccup on our side or a lost connection. Try again, or
          pick another page from the sidebar.
          {reference && (
            <span className="mt-2 block text-xs">
              Reference: <code>{reference}</code>
            </span>
          )}
        </>
      }
    >
      <Button onClick={() => retry()}>Try again</Button>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link href="/dashboard" />}
      >
        Back to dashboard
      </Button>
    </StatusPanel>
  )
}
