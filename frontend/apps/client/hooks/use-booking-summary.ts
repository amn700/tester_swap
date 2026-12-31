"use client"

import { useEffect, useState } from "react"

import { useAuth } from "@/components/auth-provider"
import { getBooking, type Booking } from "@/lib/session-api"

export type BookingSummary = Pick<
  Booking,
  "id" | "lessonId" | "lessonTitle" | "teacherId" | "teacherName" | "learnerName"
>

const cache = new Map<string, Promise<BookingSummary | null>>()

function loadSummary(bookingId: string, accessToken: string) {
  let pending = cache.get(bookingId)
  if (!pending) {
    pending = getBooking(bookingId, accessToken).then(
      ({ id, lessonId, lessonTitle, teacherId, teacherName, learnerName }) => ({
        id,
        lessonId,
        lessonTitle,
        teacherId,
        teacherName,
        learnerName,
      }),
      () => {
        cache.delete(bookingId)
        return null
      }
    )
    cache.set(bookingId, pending)
  }
  return pending
}

export function useBookingSummary(bookingId: string | null) {
  const { accessToken } = useAuth()
  const [summary, setSummary] = useState<BookingSummary | null>(null)

  useEffect(() => {
    if (!bookingId || !accessToken) return
    let active = true
    void loadSummary(bookingId, accessToken).then((loaded) => {
      if (active) setSummary(loaded)
    })
    return () => {
      active = false
    }
  }, [bookingId, accessToken])

  return bookingId && summary?.id === bookingId ? summary : null
}
