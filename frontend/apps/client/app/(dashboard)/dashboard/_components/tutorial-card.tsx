"use client"

import { useEffect, useState } from "react"
import { CheckCircleIcon, CircleIcon, XIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { useAuth } from "@/components/auth-provider"
import { getMyLessons } from "@/lib/lesson-api"

import {
  useTutorial,
  wasFinishedWithout,
} from "../../_shared/components/tutorial-provider"
import {
  TUTORIALS,
  type TutorialId,
} from "../../_shared/components/tutorial-steps"
import { DASHBOARD_CARD } from "./home-data"

const TUTORIAL_IDS = Object.keys(TUTORIALS) as TutorialId[]

const dismissedKey = (userId: string) =>
  `skillswap.tutorial-dismissed.${userId}`

function readDismissed(userId: string) {
  try {
    return window.localStorage.getItem(dismissedKey(userId)) !== null
  } catch {
    return false
  }
}

export function TutorialCard({ hasBooked }: { hasBooked: boolean }) {
  const { accessToken, currentUser } = useAuth()
  const { start } = useTutorial()
  const userId = currentUser?.id
  const [hasPublished, setHasPublished] = useState<boolean | null>(null)
  const [isDismissed, setIsDismissed] = useState(false)

  useEffect(() => {
    if (!accessToken) return
    const controller = new AbortController()
    getMyLessons(accessToken, controller.signal)
      .then((lessons) =>
        setHasPublished(lessons.some((lesson) => lesson.status !== "DRAFT"))
      )
      .catch(() => undefined)
    return () => controller.abort()
  }, [accessToken])

  if (!userId || hasPublished === null) return null
  if (isDismissed || readDismissed(userId)) return null

  const isDone: Record<TutorialId, boolean> = {
    "create-lesson": hasPublished,
    "find-lesson": hasBooked || wasFinishedWithout(userId, "find-lesson"),
  }
  const doneCount = TUTORIAL_IDS.filter((id) => isDone[id]).length

  function dismiss() {
    setIsDismissed(true)
    try {
      window.localStorage.setItem(dismissedKey(userId!), "1")
    } catch {}
  }

  return (
    <Card className={DASHBOARD_CARD}>
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Get started with SkillSwap
        </CardTitle>
        <CardDescription>
          {doneCount === TUTORIAL_IDS.length
            ? "All done. You know your way around."
            : `${doneCount} of ${TUTORIAL_IDS.length} done. Pick one and we’ll show you around.`}
        </CardDescription>
        <CardAction>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Hide the tutorials"
            onClick={dismiss}
          >
            <XIcon />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 md:grid-cols-2">
          {TUTORIAL_IDS.map((id) => {
            const { title, description } = TUTORIALS[id]
            const done = isDone[id]
            const Icon = done ? CheckCircleIcon : CircleIcon
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => start(id)}
                  className="flex h-full w-full cursor-pointer items-center gap-3 rounded-lg border border-border p-4 text-left transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <Icon
                    aria-hidden
                    weight={done ? "fill" : "regular"}
                    className={
                      done
                        ? "size-6 shrink-0 text-primary"
                        : "size-6 shrink-0 text-muted-foreground"
                    }
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-medium">
                      {title}
                      {done && <span className="sr-only"> (done)</span>}
                    </span>
                    <span className="text-muted-foreground">{description}</span>
                  </span>
                  <span className="shrink-0 font-medium text-primary">
                    {done ? "Replay" : "Start"}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
