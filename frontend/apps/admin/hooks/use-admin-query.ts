"use client"

import { useCallback, useEffect, useState } from "react"

import { useAuth } from "@/components/auth-provider"
import { describeError } from "@/lib/format"

export function useAdminQuery<T>(
  load: (token: string, signal: AbortSignal) => Promise<T>,
  key: string
) {
  const { accessToken } = useAuth()
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    setIsLoading(true)
    setError(null)
    load(accessToken, controller.signal)
      .then(setData)
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) setError(describeError(caught))
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, key, attempt])

  const reload = useCallback(() => setAttempt((count) => count + 1), [])

  return { data, setData, error, isLoading, reload }
}
