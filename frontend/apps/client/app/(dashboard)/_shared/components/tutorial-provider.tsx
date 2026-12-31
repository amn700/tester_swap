"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { CheckCircleIcon, XIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"

import { useAuth } from "@/components/auth-provider"

import { TUTORIALS, type TutorialId, type TutorialStep } from "./tutorial-steps"

interface TutorialContextValue {
  start: (id: TutorialId) => void
  finish: (id: TutorialId) => void
}

interface Running {
  id: TutorialId
  index: number
  isFinished: boolean
  isWithout?: boolean
}

interface Box {
  top: number
  left: number
  width: number
  height: number
}

type View =
  | { kind: "hidden" }
  | { kind: "lost" }
  | {
      kind: "step"
      box: Box | null
      card: { top: number; left: number } | null
      isBlocked: boolean
    }

const HIDDEN: View = { kind: "hidden" }
const SPOTLIGHT_PADDING = 6
const GAP = 12
const MARGIN = 16
const LOST_AFTER_MS = 3_000
const OPEN_DIALOG = "[data-slot='dialog-content'], [data-slot='sheet-content']"

const finishedKey = (userId: string, id: TutorialId) =>
  `skillswap.tutorial-finished.${userId}.${id}`

export function wasFinishedWithout(userId: string, id: TutorialId) {
  try {
    return window.localStorage.getItem(finishedKey(userId, id)) !== null
  } catch {
    return false
  }
}

const TutorialContext = createContext<TutorialContextValue | null>(null)

export function useTutorial() {
  const context = useContext(TutorialContext)
  if (!context) {
    throw new Error("useTutorial must be used within TutorialProvider.")
  }
  return context
}

function findTarget(name: string) {
  const matches = document.querySelectorAll<HTMLElement>(
    `[data-tutorial="${name}"]`
  )
  for (const element of matches) {
    const rect = element.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) return element
  }
  return null
}

function canShow(step: TutorialStep, pathname: string) {
  return (
    step.isOnPage(pathname) &&
    (step.href !== undefined || findTarget(step.target) !== null)
  )
}

function findNearestStep(
  steps: TutorialStep[],
  index: number,
  pathname: string
) {
  for (let next = index + 1; next < steps.length; next++) {
    if (canShow(steps[next]!, pathname)) return next
  }
  for (let previous = index - 1; previous >= 0; previous--) {
    if (canShow(steps[previous]!, pathname)) return previous
  }
  return null
}

function placeCard(
  box: Box,
  width: number,
  height: number,
  side: TutorialStep["side"]
) {
  const maxLeft = window.innerWidth - width - MARGIN
  const maxTop = window.innerHeight - height - MARGIN
  const clamp = (value: number, max: number) =>
    Math.max(MARGIN, Math.min(value, max))
  const below = box.top + box.height + GAP
  const above = box.top - height - GAP
  const right = box.left + box.width + GAP
  const left = box.left - width - GAP
  const beside = (edge: number) => ({ top: clamp(box.top, maxTop), left: edge })
  const stacked = (edge: number) => ({
    top: edge,
    left: clamp(box.left, maxLeft),
  })

  if (side === "right" && right <= maxLeft) return beside(right)
  if (below <= maxTop) return stacked(below)
  if (above >= MARGIN) return stacked(above)
  if (left >= MARGIN) return beside(left)
  if (right <= maxLeft) return beside(right)
  return null
}

export function TutorialProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth()
  const userId = currentUser?.id
  const [running, setRunning] = useState<Running | null>(null)

  const start = useCallback(
    (id: TutorialId) => setRunning({ id, index: 0, isFinished: false }),
    []
  )
  const finish = useCallback(
    (id: TutorialId) =>
      setRunning((current) =>
        current?.id === id ? { ...current, isFinished: true } : current
      ),
    []
  )
  const stop = useCallback(() => setRunning(null), [])
  const goTo = useCallback(
    (index: number) =>
      setRunning((current) => (current ? { ...current, index } : current)),
    []
  )

  function finishWithout(id: TutorialId) {
    try {
      if (userId) window.localStorage.setItem(finishedKey(userId, id), "1")
    } catch {}
    setRunning((current) =>
      current ? { ...current, isFinished: true, isWithout: true } : current
    )
  }

  const value = useMemo(() => ({ start, finish }), [start, finish])

  return (
    <TutorialContext.Provider value={value}>
      {children}
      {running && (
        <TutorialGuide
          key={running.id}
          running={running}
          onGoTo={goTo}
          onFinishWithout={() => finishWithout(running.id)}
          onStop={stop}
        />
      )}
    </TutorialContext.Provider>
  )
}

function TutorialGuide({
  running,
  onGoTo,
  onFinishWithout,
  onStop,
}: {
  running: Running
  onGoTo: (index: number) => void
  onFinishWithout: () => void
  onStop: () => void
}) {
  const pathname = usePathname()
  const { index, isFinished } = running
  const tutorial = TUTORIALS[running.id]
  const step = tutorial.steps[index]!
  const [view, setView] = useState<View>(HIDDEN)
  const cardRef = useRef<HTMLDivElement>(null)
  const shouldFocus = useRef(true)

  useEffect(() => {
    if (isFinished) return

    let frame = 0
    let lastView = ""
    let hasScrolled = false
    const startedAt = performance.now()

    function show(next: View) {
      const key = JSON.stringify(next)
      if (key === lastView) return
      lastView = key
      setView(next)
    }

    function follow() {
      frame = requestAnimationFrame(follow)

      if (document.querySelector(OPEN_DIALOG)) {
        show(HIDDEN)
        return
      }

      const target = step.isOnPage(pathname) ? findTarget(step.target) : null
      if (!target) {
        if (
          step.isOnPage(pathname) &&
          (step.href !== undefined || step.missing !== undefined)
        ) {
          show({ kind: "step", box: null, card: null, isBlocked: false })
          return
        }
        const nearest = findNearestStep(tutorial.steps, index, pathname)
        if (nearest !== null) {
          onGoTo(nearest)
        } else {
          const isLost = performance.now() - startedAt > LOST_AFTER_MS
          show(isLost ? { kind: "lost" } : HIDDEN)
        }
        return
      }

      const rect = target.getBoundingClientRect()
      if (!hasScrolled) {
        hasScrolled = true
        if (rect.top < 0 || rect.bottom > window.innerHeight) {
          target.scrollIntoView({
            block: rect.height > window.innerHeight ? "start" : "center",
          })
          return
        }
      }

      const box = {
        top: Math.round(rect.top) - SPOTLIGHT_PADDING,
        left: Math.round(rect.left) - SPOTLIGHT_PADDING,
        width: Math.round(rect.width) + SPOTLIGHT_PADDING * 2,
        height: Math.round(rect.height) + SPOTLIGHT_PADDING * 2,
      }
      show({
        kind: "step",
        box,
        card: placeCard(
          box,
          cardRef.current?.offsetWidth ?? 320,
          cardRef.current?.offsetHeight ?? 180,
          step.side
        ),
        isBlocked: !!step.needs && !findTarget(step.needs.target),
      })
    }

    follow()
    return () => cancelAnimationFrame(frame)
  }, [index, isFinished, onGoTo, pathname, step, tutorial])

  useEffect(() => {
    if (shouldFocus.current && cardRef.current) {
      shouldFocus.current = false
      cardRef.current.focus({ preventScroll: true })
    }
  })

  function goTo(next: number) {
    shouldFocus.current = true
    onGoTo(next)
  }

  if (!isFinished && view.kind === "hidden") return null

  const isLost = !isFinished && view.kind === "lost"
  const box = !isFinished && view.kind === "step" ? view.box : null
  const card = !isFinished && view.kind === "step" ? view.card : null
  const isBlocked = !isFinished && view.kind === "step" && view.isBlocked
  const finished =
    (running.isWithout && tutorial.finishedWithout) || tutorial.finished
  const title = isFinished
    ? finished.title
    : isLost
      ? "The tutorial continues elsewhere"
      : step.title
  const body = isFinished
    ? finished.body
    : isLost
      ? "The next step isn’t on this page."
      : !box && step.missing
        ? step.missing
        : isBlocked && step.needs
          ? step.needs.otherwise
          : step.body
  const link = isFinished
    ? { href: "/dashboard", label: "Back to Home" }
    : isLost
      ? { href: tutorial.home, label: "Take me there" }
      : step.href
        ? { href: step.href, label: "Take me there" }
        : null
  const previous = tutorial.steps[index - 1]
  const canGoBack =
    !isFinished && !isLost && previous?.hasNext && canShow(previous, pathname)

  return createPortal(
    <>
      {box && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-40 rounded-lg shadow-[0_0_0_200vmax_rgb(0_0_0/0.45)] ring-2 ring-primary"
          style={box}
        />
      )}
      <div
        ref={cardRef}
        role="region"
        aria-label="Tutorial"
        tabIndex={-1}
        className="fixed z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-xl bg-popover p-4 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none"
        style={card ?? { right: MARGIN, bottom: MARGIN }}
        onMouseDown={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key === "Escape") onStop()
        }}
      >
        <div className="flex items-start gap-2">
          {isFinished && (
            <CheckCircleIcon
              aria-hidden
              weight="fill"
              className="mt-0.5 size-5 shrink-0 text-primary"
            />
          )}
          <div
            className="flex min-w-0 flex-1 flex-col gap-1"
            aria-live="polite"
          >
            <p className="font-semibold">{title}</p>
            <p className="text-muted-foreground">{body}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={isFinished ? "Close" : "End tutorial"}
            onClick={onStop}
          >
            <XIcon />
          </Button>
        </div>
        <div className="flex min-h-8 items-center gap-2">
          {!isFinished && !isLost && (
            <p className="mr-auto text-xs text-muted-foreground">
              Step {index + 1} of {tutorial.steps.length}
            </p>
          )}
          {canGoBack && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => goTo(index - 1)}
            >
              Back
            </Button>
          )}
          {link && (
            <Button
              nativeButton={false}
              className="ml-auto"
              render={<Link href={link.href}>{link.label}</Link>}
              onClick={isFinished ? onStop : undefined}
            />
          )}
          {!isFinished && !isLost && step.hasNext && (
            <Button type="button" onClick={() => goTo(index + 1)}>
              Next
            </Button>
          )}
          {isBlocked && (
            <Button
              type="button"
              onClick={() => {
                shouldFocus.current = true
                onFinishWithout()
              }}
            >
              Finish
            </Button>
          )}
        </div>
      </div>
    </>,
    document.body
  )
}
