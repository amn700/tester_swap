"use client"

import { useId, useState } from "react"
import { StarIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { toast } from "@workspace/ui/components/sonner"

import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import { createReview, type UserReview } from "@/lib/review-api"
import type { Booking } from "@/lib/session-api"
import { cn } from "@/lib/utils"

import { getPartner } from "./booking-actions"

const COMMENT_MAX = 500

const REVIEW_ERRORS: Record<string, string> = {
  UNAUTHENTICATED: "Your session expired. Sign in again to leave a review.",
  REVIEW_ALREADY_EXISTS: "You already reviewed this session.",
  BOOKING_NOT_COMPLETED: "You can review this session once it is completed.",
  REVIEW_STARS_RANGE: "Pick between 1 and 5 stars.",
  REVIEW_COMMENT_LENGTH: `Keep the comment to ${COMMENT_MAX} characters or fewer.`,
  BOOKING_NOT_FOUND: "This session no longer exists.",
}

const STALE_CODES = new Set([
  "REVIEW_ALREADY_EXISTS",
  "BOOKING_NOT_COMPLETED",
  "BOOKING_NOT_FOUND",
])

const STAR_LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"]

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    return (
      REVIEW_ERRORS[error.code] ??
      `The review could not be saved (${error.code}). Try again.`
    )
  }
  return "Could not reach the server. Check your connection and try again."
}

export function ReviewDialog({
  booking,
  open,
  onOpenChange,
  onReviewed,
  onStale,
  mustReview = false,
}: {
  booking: Booking | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onReviewed: (review: UserReview) => void
  onStale?: () => void
  mustReview?: boolean
}) {
  const { accessToken, currentUser } = useAuth()
  const ids = useId()
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!booking) return null

  const partner = getPartner(booking, currentUser?.id)

  function reset() {
    setStars(0)
    setComment("")
    setError(null)
  }

  async function submit() {
    if (!booking || isSaving || stars === 0) return
    if (!accessToken) {
      setError(REVIEW_ERRORS.UNAUTHENTICATED ?? null)
      return
    }
    setIsSaving(true)
    setError(null)
    try {
      const trimmed = comment.trim()
      const review = await createReview(
        booking.id,
        { stars, ...(trimmed ? { comment: trimmed } : {}) },
        accessToken
      )
      onReviewed(review)
      onOpenChange(false)
      reset()
      toast.success(`Thanks! Your review of ${partner.name} is saved.`)
    } catch (saveError) {
      setError(describeError(saveError))
      if (saveError instanceof ApiError && STALE_CODES.has(saveError.code)) {
        onStale?.()
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSaving || (mustReview && !next)) return
        if (!next) reset()
        onOpenChange(next)
      }}
    >
      <DialogContent showCloseButton={!mustReview}>
        <DialogHeader className="wrap-anywhere">
          <DialogTitle>Review {partner.name}</DialogTitle>
          <DialogDescription>
            How was{" "}
            <span className="font-medium text-foreground">
              {booking.lessonTitle}
            </span>{" "}
            {partner.isTeacher ? "with your learner" : "with your teacher"}?
            Reviews are public on their profile and can&apos;t be edited.
            {mustReview && " Submit your review to continue."}
          </DialogDescription>
        </DialogHeader>

        <form
          id={`${ids}-form`}
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">
              Rating <span className="text-muted-foreground">*</span>
            </legend>
            <div className="flex items-center gap-1">
              {STAR_LABELS.map((label, index) => {
                const value = index + 1
                return (
                  <label
                    key={value}
                    className="cursor-pointer rounded-md p-1 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                  >
                    <input
                      type="radio"
                      name="stars"
                      value={value}
                      checked={stars === value}
                      onChange={() => setStars(value)}
                      disabled={isSaving}
                      className="sr-only"
                    />
                    <StarIcon
                      aria-hidden
                      weight={value <= stars ? "fill" : "regular"}
                      className={cn(
                        "size-7 transition-colors",
                        value <= stars
                          ? "text-amber-400"
                          : "text-muted-foreground"
                      )}
                    />
                    <span className="sr-only">
                      {value} {value === 1 ? "star" : "stars"}, {label}
                    </span>
                  </label>
                )
              })}
              <span className="ml-2 text-sm text-muted-foreground">
                {stars ? STAR_LABELS[stars - 1] : "Pick a rating"}
              </span>
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${ids}-comment`} className="text-sm font-medium">
              Comment <span className="text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id={`${ids}-comment`}
              rows={4}
              maxLength={COMMENT_MAX}
              value={comment}
              disabled={isSaving}
              onChange={(event) => setComment(event.target.value)}
              placeholder="What went well? What could be better?"
              aria-describedby={`${ids}-count`}
              className="min-h-24 w-full resize-y rounded-md border border-input bg-input/30 px-2.5 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
            />
            <p id={`${ids}-count`} className="text-xs text-muted-foreground">
              {comment.length} / {COMMENT_MAX}
            </p>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </form>

        <DialogFooter>
          {!mustReview && (
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => {
                reset()
                onOpenChange(false)
              }}
            >
              Not now
            </Button>
          )}
          <Button
            type="submit"
            form={`${ids}-form`}
            disabled={isSaving || stars === 0}
          >
            {isSaving ? "Saving…" : "Submit review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
