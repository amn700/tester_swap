import { useEffect, useState } from "react"

import { AWAY_AFTER_MS } from "@/lib/presence"

const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "scroll",
  "touchstart",
] as const

export function useIsIdle(awayAfter = AWAY_AFTER_MS) {
  const [isIdle, setIsIdle] = useState(false)

  useEffect(() => {
    let lastActivity = Date.now()
    let idle = false
    let timer: ReturnType<typeof setTimeout> | undefined

    const check = () => {
      const quietFor = Date.now() - lastActivity
      if (quietFor >= awayAfter) {
        idle = true
        setIsIdle(true)
      } else {
        timer = setTimeout(check, awayAfter - quietFor)
      }
    }
    const onActivity = () => {
      lastActivity = Date.now()
      if (!idle) return
      idle = false
      setIsIdle(false)
      timer = setTimeout(check, awayAfter)
    }
    const onVisibility = () => {
      if (!document.hidden) onActivity()
    }

    for (const type of ACTIVITY_EVENTS) {
      window.addEventListener(type, onActivity, {
        passive: true,
        capture: true,
      })
    }
    document.addEventListener("visibilitychange", onVisibility)
    timer = setTimeout(check, awayAfter)

    return () => {
      clearTimeout(timer)
      for (const type of ACTIVITY_EVENTS) {
        window.removeEventListener(type, onActivity, { capture: true })
      }
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [awayAfter])

  return isIdle
}
