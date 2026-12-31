"use client"

import { Sheet, SheetContent } from "@workspace/ui/components/sheet"
import { useAuth } from "@/components/auth-provider"
import { useLabBooking } from "../_components/lab-booking-context"
import { ChatPanelContent } from "./chat-panel-content"
import { useSessionChat } from "./use-session-chat"

export default function LabChatPanel({
  open,
  onOpenChange,
  isCompact,
  onUnreadMessage,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  isCompact: boolean
  onUnreadMessage: () => void
}) {
  const booking = useLabBooking()
  const { currentUser } = useAuth()
  const chat = useSessionChat({ open, onUnreadMessage })

  const partnerName =
    currentUser?.id === booking.teacherId
      ? booking.learnerName
      : booking.teacherName
  const contentProps = {
    ...chat,
    currentUserId: currentUser?.id ?? null,
    partnerName,
  }

  if (isCompact) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-[min(100vw,32rem)] max-w-none p-0 sm:max-w-none"
        >
          <ChatPanelContent
            isSheet
            {...contentProps}
            onClose={() => onOpenChange(false)}
          />
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <aside
      aria-label="Session chat"
      aria-hidden={!open}
      inert={!open}
      className={`hidden h-full shrink-0 overflow-hidden transition-[width,padding] duration-200 ease-out lg:flex ${open ? "w-[496px] p-2 2xl:w-[576px]" : "w-0 p-0"}`}
    >
      <div className="h-full w-[480px] min-w-[480px] overflow-hidden rounded-xl border bg-muted/40 shadow-sm 2xl:w-[560px] 2xl:min-w-[560px]">
        <ChatPanelContent
          {...contentProps}
          onClose={() => onOpenChange(false)}
        />
      </div>
    </aside>
  )
}
