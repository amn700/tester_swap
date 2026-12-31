"use client"

import { currentTab, LabNavigationItems } from "@/lib/lab-navigation"
import {
  ChatIcon,
  ClockCountdownIcon,
  SignOutIcon,
} from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import { LogoMark } from "@workspace/ui/components/skillswap-logo"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

import { useAuth } from "@/components/auth-provider"

import { getPartner } from "../../_shared/components/booking-actions"
import { NotificationBell } from "../../_shared/components/notification-bell"
import { ReportDialog } from "../../_shared/components/report-dialog"
import { useCall } from "../video/_components/call-provider"
import { useLabBooking } from "./lab-booking-context"
import { CountdownTimer } from "./session-countdown"
import { useLeaveSession } from "./use-leave-session"

export default function LabNavbar({
  chatOpen,
  unreadChatCount,
  onToggleChat,
}: {
  chatOpen: boolean
  unreadChatCount: number
  onToggleChat: () => void
}) {
  const pathname = usePathname()
  const booking = useLabBooking()
  const { currentUser } = useAuth()
  const { callState } = useCall()

  return (
    <header className="flex h-12 min-h-12 shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-background px-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <LogoMark title="SkillSwap" className="h-5 text-foreground md:hidden" />
        <h1 className="hidden truncate text-sm leading-tight font-semibold sm:block">
          Session room
        </h1>
      </div>

      <nav
        aria-label="Lab tools"
        className="flex shrink-0 items-center gap-0.5 rounded-lg bg-muted/40 p-0.5"
      >
        {LabNavigationItems.map((item) => {
          const isActive = currentTab(pathname, item.href)
          const inCall = item.href === "/lab/video" && callState !== "idle"
          const label = inCall ? `${item.label}, in call` : item.label

          return (
            <Button
              key={item.href}
              variant={isActive ? "secondary" : "ghost"}
              render={
                <Link
                  href={`${item.href}?bookingId=${encodeURIComponent(booking.id)}`}
                />
              }
              nativeButton={false}
              size="sm"
              className="relative h-8 w-8 rounded-md px-0 xl:w-auto xl:px-2.5"
              aria-label={label}
              title={label}
              aria-current={isActive ? "page" : undefined}
            >
              <item.icon className="size-4" weight="bold" />
              <span className="hidden xl:inline">{item.label}</span>
              {inCall && (
                <span className="absolute top-1 right-1 size-2 rounded-full bg-destructive" />
              )}
            </Button>
          )
        })}
      </nav>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <NotificationBell newTab />

        <div
          aria-label="Session time remaining"
          className="inline-flex h-8 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground sm:gap-1.5 sm:px-2"
        >
          <ClockCountdownIcon className="size-4 shrink-0" />
          <span className="hidden sm:inline">Time left</span>
          <CountdownTimer
            target={booking.endsAt}
            className="font-mono font-medium text-foreground tabular-nums"
          />
        </div>

        <ReportDialog
          isInToolbar
          bookingId={booking.id}
          name={getPartner(booking, currentUser?.id).name}
        />

        <Button
          variant={chatOpen ? "secondary" : "ghost"}
          size="sm"
          className="relative h-8 w-8 gap-2 px-0 xl:w-auto xl:px-3"
          onClick={onToggleChat}
          aria-expanded={chatOpen}
          aria-controls="lab-session-chat"
          aria-label={
            chatOpen
              ? "Close chat"
              : unreadChatCount > 0
                ? `Open chat, ${unreadChatCount} unread messages`
                : "Open chat"
          }
          title={chatOpen ? "Close chat" : "Open chat"}
        >
          <span className="relative inline-flex">
            <ChatIcon className="size-4" weight="bold" />
            {unreadChatCount > 0 && (
              <span className="text-destructive-foreground absolute -top-2 -right-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] leading-none font-bold ring-2 ring-background">
                {unreadChatCount > 99 ? "99+" : unreadChatCount}
              </span>
            )}
          </span>
          <span className="hidden xl:inline">Chat</span>
        </Button>

        <LabExitDialog />
      </div>
    </header>
  )
}

function LabExitDialog() {
  const [open, setOpen] = useState(false)
  const { leave, canComplete, isPending } = useLeaveSession()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="destructive"
            size="sm"
            className="h-8 w-8 gap-2 rounded-[var(--client-control-radius)] px-0 xl:w-auto xl:px-3"
            aria-label="Exit session"
            title="Exit session"
          >
            <SignOutIcon className="size-4" weight="bold" />
            <span className="hidden xl:inline">Exit</span>
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Leave this session?</DialogTitle>
          <DialogDescription>
            Screen sharing stops and the chat is cleared. Your whiteboard stays
            saved on this device.{" "}
            {canComplete
              ? "Leaving marks the session complete."
              : "Only the teacher can mark this session complete."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Stay
          </Button>
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={async () => {
              if (await leave()) setOpen(false)
            }}
          >
            {isPending
              ? "Completing…"
              : canComplete
                ? "Complete and leave"
                : "Leave session"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
