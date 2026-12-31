"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"

import {
  errorReference,
  StatusScreen,
} from "./_components/status/status-screen"

export default function RootError({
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
    <StatusScreen
      eyebrow="Something broke"
      title="We couldn’t load this page"
      description={
        <>
          It may be a hiccup on our side or a lost connection. Try again in a
          moment.
          {reference && (
            <span className="mt-2 block text-xs">
              Reference: <code>{reference}</code>
            </span>
          )}
        </>
      }
    >
      <Button onClick={() => retry()}>Try again</Button>
      <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
        Home page
      </Button>
    </StatusScreen>
  )
}
