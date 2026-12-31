"use client"

import { StarIcon } from "@phosphor-icons/react"
import { cn } from "cn"

export function StarRating({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const label = Number.isInteger(value) ? value : value.toFixed(1)

  return (
    <span
      role="img"
      aria-label={`${label} out of 5 stars`}
      className={cn("flex items-center gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = value >= star - 0.25
        return (
          <StarIcon
            key={star}
            aria-hidden
            weight={isFilled ? "fill" : "regular"}
            className={cn(
              "size-4",
              isFilled ? "text-amber-400" : "text-muted-foreground/60"
            )}
          />
        )
      })}
    </span>
  )
}
