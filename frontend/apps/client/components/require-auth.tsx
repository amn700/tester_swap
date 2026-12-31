"use client"

import { useEffect } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Button } from "@workspace/ui/components/button"

import { useAuth } from "@/components/auth-provider"

import {
  LoadingScreen,
  StatusScreen,
} from "@/app/_components/status/status-screen"

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { accessToken, isLoading, isUnreachable, retrySession } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const query = searchParams.toString()
  const isSignedOut = !isLoading && !isUnreachable && !accessToken

  useEffect(() => {
    if (!isSignedOut) return
    const here = query ? `${pathname}?${query}` : pathname
    router.replace(`/signin?next=${encodeURIComponent(here)}`)
  }, [isSignedOut, pathname, query, router])

  if (!accessToken && isUnreachable) {
    return (
      <StatusScreen
        eyebrow="No connection"
        title="Couldn’t reach SkillSwap"
        description="You may still be signed in. Check your connection, then try again."
      >
        <Button onClick={retrySession}>Try again</Button>
      </StatusScreen>
    )
  }

  if (!accessToken) {
    return isSignedOut ? (
      <LoadingScreen
        title="Redirecting to sign in…"
        description="Sign in to open this page."
      />
    ) : (
      <LoadingScreen />
    )
  }

  return children
}
