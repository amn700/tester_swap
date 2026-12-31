"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

import { ApiError } from "@/lib/api-client"
import type { Lesson } from "@/lib/lesson-api"

export function DeleteLessonDialog({
  lesson,
  onOpenChange,
  onDelete,
  onPause,
}: {
  lesson: Lesson | null
  onOpenChange: (open: boolean) => void
  onDelete: (lesson: Lesson) => Promise<void>
  onPause: (lesson: Lesson) => Promise<void>
}) {
  const [isWorking, setIsWorking] = useState(false)
  const [hasBookings, setHasBookings] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function close() {
    setHasBookings(false)
    setError(null)
    onOpenChange(false)
  }

  async function run(action: () => Promise<void>) {
    setIsWorking(true)
    setError(null)
    try {
      await action()
      close()
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "LESSON_HAS_BOOKINGS") {
        setHasBookings(true)
      } else if (
        caught instanceof ApiError &&
        caught.code === "LESSON_NOT_FOUND"
      ) {
        setError("This lesson was already deleted.")
      } else if (caught instanceof TypeError) {
        setError(
          "Couldn’t reach SkillSwap. Check your connection and try again."
        )
      } else {
        setError("The lesson couldn’t be changed. Try again.")
      }
    } finally {
      setIsWorking(false)
    }
  }

  const canPause = lesson?.status === "ACTIVE"

  return (
    <Dialog
      open={lesson !== null}
      onOpenChange={(next) => {
        if (isWorking) return
        if (!next) close()
      }}
    >
      {lesson && (
        <DialogContent>
          <DialogHeader className="wrap-anywhere">
            <DialogTitle>
              {hasBookings
                ? "This lesson can’t be deleted"
                : `Delete ${lesson.title}?`}
            </DialogTitle>
            <DialogDescription>
              {hasBookings
                ? `Learners have booked ${lesson.title}, so it stays: its sessions and reviews are part of their history too.${
                    canPause
                      ? " Pause it to take it out of Discover. Sessions already booked go ahead."
                      : " It is already out of Discover."
                  }`
                : "It’s removed for good. A lesson someone has booked can’t be deleted, only paused."}
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isWorking}
              onClick={close}
            >
              {hasBookings ? "Close" : "Keep lesson"}
            </Button>
            {!hasBookings ? (
              <Button
                type="button"
                variant="destructive"
                disabled={isWorking}
                onClick={() => void run(() => onDelete(lesson))}
              >
                {isWorking ? "Deleting…" : "Delete lesson"}
              </Button>
            ) : (
              canPause && (
                <Button
                  type="button"
                  disabled={isWorking}
                  onClick={() => void run(() => onPause(lesson))}
                >
                  {isWorking ? "Pausing…" : "Pause lesson"}
                </Button>
              )
            )}
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}
