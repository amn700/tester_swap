"use client"

import { useEffect } from "react"
import { Button } from "@workspace/ui/components/button"

import "./client-theme.css"
import "./client-rounded.css"
import {
  errorReference,
  StatusScreen,
} from "./_components/status/status-screen"

export default function GlobalError({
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
    <html lang="en" className="client-rounded dark font-sans antialiased">
      <body>
        <title>Something went wrong · SkillSwap</title>
        <StatusScreen
          eyebrow="Something broke"
          title="SkillSwap couldn’t start"
          description={
            <>
              Something went wrong while loading the app. Try again, or reload
              the page.
              {reference && (
                <span className="mt-2 block text-xs">
                  Reference: <code>{reference}</code>
                </span>
              )}
            </>
          }
        >
          <Button onClick={() => retry()}>Try again</Button>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Reload the page
          </Button>
        </StatusScreen>
      </body>
    </html>
  )
}
