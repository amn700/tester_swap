"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { ApiError } from "@/lib/api-client"
import { getBooking, isLabBookingOpen, type Booking } from "@/lib/session-api"
import { Button } from "@workspace/ui/components/button"
import { LoadingScreen } from "../../../_components/status/status-screen"
import LabChatPanel from "../_chat/lab-chat-panel"
import { CallProvider } from "../video/_components/call-provider"
import { LabBookingProvider, useLabRoomPresence } from "./lab-booking-context"
import LabNavbar from "./lab-navbar"
import { SessionPresenceDialog } from "./session-presence-dialog"

type GateProblem =
  | "no-session"
  | "signed-out"
  | "not-found"
  | "not-confirmed"
  | "completed"
  | "cancelled"
  | "failed"

const GATE_PROBLEMS: Record<GateProblem, string> = {
  "no-session": "No session was selected.",
  "signed-out": "Your sign-in expired. Sign in again to open this room.",
  "not-found":
    "This session doesn’t exist, or you aren’t one of its participants.",
  "not-confirmed": "The teacher hasn’t confirmed this session yet.",
  completed: "This session is complete, so its room is closed.",
  cancelled: "This session was cancelled, so its room is closed.",
  failed:
    "The session couldn’t be loaded. Check your connection and try again.",
}

function describeGateError(error: unknown): GateProblem {
  if (!(error instanceof ApiError)) return "failed"
  if (error.status === 401) return "signed-out"
  return [400, 403, 404].includes(error.status) ? "not-found" : "failed"
}

type BookingGate =
  | { key: string; status: "loading" | GateProblem }
  | { key: string; status: "ready"; booking: Booking }
  | { key: string; status: "not-started"; booking: Booking }

export default function LabWorkspace({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const bookingId = searchParams.get("bookingId")
  const { accessToken, currentUser, isLoading } = useAuth()
  const isSignedIn = accessToken !== null
  const accessTokenRef = useRef(accessToken)
  const accessKey = `${bookingId ?? ""}:${currentUser?.id ?? ""}`
  const [gate, setGate] = useState<BookingGate>({
    key: "",
    status: "loading",
  })
  const [attempt, setAttempt] = useState(0)
  const [chatOpen, setChatOpen] = useState(true)
  const [unreadChatCount, setUnreadChatCount] = useState(0)
  const [isCompact, setIsCompact] = useState(false)

  const handleChatOpenChange = useCallback((open: boolean) => {
    setChatOpen(open)
    if (open) setUnreadChatCount(0)
  }, [])

  const handleIncomingChatMessage = useCallback(() => {
    setUnreadChatCount((count) => count + 1)
  }, [])

  useEffect(() => {
    setUnreadChatCount(0)
  }, [bookingId])

  useEffect(() => {
    accessTokenRef.current = accessToken
  }, [accessToken])

  useEffect(() => {
    if (isLoading) return
    const token = accessTokenRef.current
    if (!bookingId || !isSignedIn || !token) {
      setGate({
        key: accessKey,
        status: bookingId ? "signed-out" : "no-session",
      })
      return
    }

    const controller = new AbortController()
    setGate({ key: accessKey, status: "loading" })
    getBooking(bookingId, token, controller.signal)
      .then((booking) => {
        if (isLabBookingOpen(booking)) {
          setGate({ key: accessKey, status: "ready", booking })
        } else if (booking.status === "CONFIRMED") {
          setGate({ key: accessKey, status: "not-started", booking })
        } else {
          setGate({
            key: accessKey,
            status:
              booking.status === "COMPLETED"
                ? "completed"
                : booking.status === "CANCELLED"
                  ? "cancelled"
                  : "not-confirmed",
          })
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setGate({ key: accessKey, status: describeGateError(error) })
        }
      })

    return () => controller.abort()
  }, [accessKey, attempt, bookingId, isLoading, isSignedIn])

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1240px)")
    const syncViewport = () => {
      setIsCompact(media.matches)
      if (media.matches) setChatOpen(false)
    }

    syncViewport()
    media.addEventListener("change", syncViewport)
    return () => media.removeEventListener("change", syncViewport)
  }, [])

  if (pathname === "/lab") return <>{children}</>

  if (isLoading || gate.key !== accessKey || gate.status === "loading") {
    return (
      <LoadingScreen
        title="Checking your session…"
        description="Making sure your booked session has started."
      />
    )
  }

  if (gate.status === "not-started") {
    return (
      <LabGateMessage>
        This confirmed session’s room opens at{" "}
        {new Date(gate.booking.startsAt).toLocaleString()}.
      </LabGateMessage>
    )
  }

  if (gate.status !== "ready") {
    return (
      <LabGateMessage
        onRetry={
          gate.status === "failed"
            ? () => setAttempt((current) => current + 1)
            : undefined
        }
      >
        {GATE_PROBLEMS[gate.status]}
      </LabGateMessage>
    )
  }

  return (
    <LabBookingProvider key={gate.booking.id} booking={gate.booking}>
      <CallProvider>
        <ReadySessionWorkspace
          booking={gate.booking}
          chatOpen={chatOpen}
          unreadChatCount={unreadChatCount}
          onToggleChat={() => handleChatOpenChange(!chatOpen)}
          onChatOpenChange={handleChatOpenChange}
          isCompact={isCompact}
          onUnreadMessage={handleIncomingChatMessage}
        >
          {children}
        </ReadySessionWorkspace>
      </CallProvider>
    </LabBookingProvider>
  )
}

function ReadySessionWorkspace({
  booking,
  chatOpen,
  unreadChatCount,
  onToggleChat,
  onChatOpenChange,
  isCompact,
  onUnreadMessage,
  children,
}: {
  booking: Booking
  chatOpen: boolean
  unreadChatCount: number
  onToggleChat: () => void
  onChatOpenChange: (open: boolean) => void
  isCompact: boolean
  onUnreadMessage: () => void
  children: React.ReactNode
}) {
  const presence = useLabRoomPresence()
  const { currentUser } = useAuth()
  const isLocked = presence.status === "offline"
  const partnerName =
    booking.teacherId === currentUser?.id
      ? booking.learnerName
      : booking.teacherName

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        className="flex min-h-0 flex-1 flex-col"
        inert={isLocked}
        aria-hidden={isLocked}
      >
        <LabNavbar
          chatOpen={chatOpen}
          unreadChatCount={unreadChatCount}
          onToggleChat={onToggleChat}
        />
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4">
            {children}
          </main>
          <LabChatPanel
            open={chatOpen}
            onOpenChange={onChatOpenChange}
            isCompact={isCompact}
            onUnreadMessage={onUnreadMessage}
          />
        </div>
      </div>
      {presence.status === "offline" && (
        <SessionPresenceDialog presence={presence} partnerName={partnerName} />
      )}
    </div>
  )
}

function LabGateMessage({
  children,
  onRetry,
}: {
  children: React.ReactNode
  onRetry?: () => void
}) {
  return (
    <main className="grid min-h-0 flex-1 place-items-center p-6 text-center">
      <div className="max-w-md space-y-3">
        <h1 className="text-lg font-semibold">Session room unavailable</h1>
        <p className="text-sm text-muted-foreground">{children}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
          <Button
            variant={onRetry ? "outline" : "default"}
            render={<Link href="/lab" />}
            nativeButton={false}
          >
            Choose a session
          </Button>
        </div>
      </div>
    </main>
  )
}
