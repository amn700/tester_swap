"use client"

import { useEffect, useState } from "react"

type CountdownTarget = string | number | null

function getTargetTimestamp(target: CountdownTarget) {
  if (typeof target === "number") return Number.isFinite(target) ? target : null
  if (typeof target === "string") {
    const timestamp = Date.parse(target)
    return Number.isFinite(timestamp) ? timestamp : null
  }
  return null
}

export function useCountdown(target: CountdownTarget) {
  const targetTimestamp = getTargetTimestamp(target)
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    if (targetTimestamp === null) {
      setNow(null)
      return
    }

    const update = () => setNow(Date.now())
    update()
    const interval = window.setInterval(update, 1000)
    return () => window.clearInterval(interval)
  }, [targetTimestamp])

  return targetTimestamp === null || now === null
    ? null
    : Math.max(0, targetTimestamp - now)
}

export function formatCountdown(remainingMs: number | null) {
  if (remainingMs === null) return "--:--:--"

  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(":")
}

export function CountdownTimer({
  target,
  className,
}: {
  target: CountdownTarget
  className?: string
}) {
  const remainingMs = useCountdown(target)
  const display = formatCountdown(remainingMs)

  return (
    <time aria-label={`Time remaining: ${display}`} className={className}>
      {display}
    </time>
  )
}
