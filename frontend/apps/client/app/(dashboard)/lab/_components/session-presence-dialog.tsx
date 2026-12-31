"use client"

import { useEffect, useRef } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { formatCountdown, useCountdown } from "./session-countdown"
import type { LabRoomPresence } from "./lab-booking-context"
import { useLeaveSession } from "./use-leave-session"

export function SessionPresenceDialog({
  presence,
  partnerName,
}: {
  presence: Extract<LabRoomPresence, { status: "offline" }>
  partnerName: string
}) {
  const remaining = useCountdown(presence.reconnectDeadline)
  const { leave, canComplete, isPending } = useLeaveSession()
  const hasExpired = remaining !== null && remaining <= 0
  const autoLeaveTriggered = useRef(false)

  useEffect(() => {
    if (hasExpired && !autoLeaveTriggered.current) {
      autoLeaveTriggered.current = true
      leave()
    }
  }, [hasExpired, leave])

  return (
    <Dialog open onOpenChange={() => {}}>
      <DialogContent showCloseButton={false}>
        <DialogHeader className="wrap-anywhere">
          <DialogTitle>{partnerName} isn’t responding</DialogTitle>
          <DialogDescription>
            The room is read-only while we wait for them to reconnect.{" "}
            {canComplete
              ? "You can also finish now, which marks the session complete."
              : "You can also finish now. If the teacher doesn’t mark the session complete, that happens automatically about an hour after its end time."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-4 py-3">
          <span className="text-sm font-medium">
            {remaining === null || remaining > 0
              ? "Reconnect time"
              : "Reconnect window expired"}
          </span>
          <time className="font-mono text-lg font-semibold tabular-nums">
            {formatCountdown(remaining)}
          </time>
        </div>
        <DialogFooter>
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={async () => {
              await leave()
            }}
          >
            {isPending ? "Finishing…" : "Finish session"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
