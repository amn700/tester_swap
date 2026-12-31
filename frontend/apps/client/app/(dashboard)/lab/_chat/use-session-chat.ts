"use client"

import "../_components/zod-config"
import { useCallback, useEffect, useRef, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import {
  CHAT_PAGE_SIZE,
  getSessionChatHistory,
  mergeSessionChatMessages,
  parseSessionChatMessage,
  type SessionChatMessage,
} from "@/lib/session-chat-api"
import { useRealtime } from "../../_shared/components/realtime-provider"
import { useLabBooking } from "../_components/lab-booking-context"

export function useSessionChat({
  open,
  onUnreadMessage,
}: {
  open: boolean
  onUnreadMessage: () => void
}) {
  const booking = useLabBooking()
  const { accessToken, currentUser } = useAuth()
  const {
    connectionCount,
    isConnected: realtimeConnected,
    subscribe: subscribeRealtime,
    publish: publishRealtime,
  } = useRealtime()
  const [messages, setMessages] = useState<SessionChatMessage[]>([])
  const [draft, setDraft] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [hasOlder, setHasOlder] = useState(false)
  const [isLoadingOlder, setIsLoadingOlder] = useState(false)
  const hasLoadedOlderRef = useRef(false)
  const accessTokenRef = useRef(accessToken)
  const sendingRef = useRef(false)
  const draftRef = useRef("")
  const openRef = useRef(open)
  const receivedMessageIdsRef = useRef(new Set<string>())
  const sendTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    accessTokenRef.current = accessToken
  }, [accessToken])

  const finishSending = useCallback(() => {
    sendingRef.current = false
    setIsSending(false)
    if (sendTimeoutRef.current) {
      clearTimeout(sendTimeoutRef.current)
      sendTimeoutRef.current = null
    }
  }, [])

  useEffect(() => {
    setMessages([])
    draftRef.current = ""
    setDraft("")
    setError(null)
    finishSending()
  }, [booking.id, finishSending])

  useEffect(() => {
    const unsubscribeMessages = subscribeRealtime(
      "/user/queue/messages",
      (body) => {
        const message = parseSessionChatMessage(body)
        if (!message || message.bookingId !== booking.id) return
        if (receivedMessageIdsRef.current.has(message.id)) return
        receivedMessageIdsRef.current.add(message.id)

        setMessages((current) => mergeSessionChatMessages(current, [message]))
        setError(null)
        if (message.senderId !== currentUser?.id && !openRef.current) {
          onUnreadMessage()
        }
        if (message.senderId === currentUser?.id && sendingRef.current) {
          draftRef.current = ""
          setDraft("")
          finishSending()
        }
      }
    )
    const unsubscribeErrors = subscribeRealtime(
      "/user/queue/errors",
      (incoming) => {
        if (!sendingRef.current) return
        if (
          typeof incoming !== "object" ||
          incoming === null ||
          !("code" in incoming) ||
          typeof incoming.code !== "string"
        ) {
          return
        }

        setError(
          incoming.code === "CHAT_CLOSED"
            ? "This session chat is closed."
            : incoming.code === "BOOKING_NOT_FOUND"
              ? "You are not a participant in this session."
              : incoming.code === "VALIDATION_FAILED"
                ? "Messages must be between 1 and 2000 characters."
                : "Message could not be sent. Please try again."
        )
        finishSending()
      }
    )

    return () => {
      unsubscribeMessages()
      unsubscribeErrors()
    }
  }, [
    booking.id,
    currentUser?.id,
    finishSending,
    onUnreadMessage,
    subscribeRealtime,
  ])

  useEffect(() => {
    const token = accessTokenRef.current
    if (!token) return

    const controller = new AbortController()
    setIsLoading(true)
    getSessionChatHistory(booking.id, token, 0, controller.signal)
      .then((page) => {
        setMessages((current) =>
          mergeSessionChatMessages(current, page.content)
        )
        if (!hasLoadedOlderRef.current) setHasOlder(page.page.totalPages > 1)
        setError(null)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Could not load session messages.")
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [booking.id, connectionCount])

  const loadOlderMessages = async () => {
    const token = accessTokenRef.current
    if (!token || isLoadingOlder) return

    setIsLoadingOlder(true)
    try {
      const pageNumber = Math.floor(messages.length / CHAT_PAGE_SIZE)
      const { content, page } = await getSessionChatHistory(
        booking.id,
        token,
        pageNumber
      )
      hasLoadedOlderRef.current = true
      setMessages((current) => mergeSessionChatMessages(current, content))
      setHasOlder(pageNumber + 1 < page.totalPages)
      setError(null)
    } catch {
      setError("Could not load older messages.")
    } finally {
      setIsLoadingOlder(false)
    }
  }

  useEffect(
    () => () => {
      if (sendTimeoutRef.current) clearTimeout(sendTimeoutRef.current)
    },
    []
  )

  const onDraftChange = (value: string) => {
    draftRef.current = value
    setDraft(value)
  }

  const sendMessage = () => {
    const content = draft.trim()
    if (!content || sendingRef.current) return

    const published = publishRealtime("/app/chat.send", {
      bookingId: booking.id,
      content,
    })
    if (!published) {
      setError("Chat is reconnecting. Your draft is still here.")
      return
    }

    sendingRef.current = true
    setIsSending(true)
    setError(null)
    sendTimeoutRef.current = setTimeout(() => {
      sendingRef.current = false
      setIsSending(false)
      setError("No confirmation received. You can try sending again.")
    }, 10_000)
  }

  return {
    messages,
    draft,
    onDraftChange,
    onSend: sendMessage,
    hasOlder,
    isLoadingOlder,
    onLoadOlder: () => void loadOlderMessages(),
    isLoading,
    isSending,
    isConnected: realtimeConnected,
    error,
  }
}
