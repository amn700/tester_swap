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
import { Client, type StompSubscription } from "@stomp/stompjs"

import { useAuth } from "@/components/auth-provider"
import { WS_URL } from "@/lib/api-config"
import { refreshAccessToken } from "@/lib/auth-client"

type Handler = (body: unknown) => void

type RealtimeContextValue = {
  connectionCount: number
  isConnected: boolean
  subscribe: (destination: string, handler: Handler) => () => void
  publish: (destination: string, body: unknown) => boolean
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null)

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, currentUser } = useAuth()
  const userId = currentUser?.id ?? null
  const [connectionCount, setConnectionCount] = useState(0)
  const [isConnected, setIsConnected] = useState(false)
  const tokenRef = useRef(accessToken)
  const clientRef = useRef<Client | null>(null)
  const handlers = useRef(new Map<string, Set<Handler>>())
  const subscriptions = useRef(new Map<string, StompSubscription>())

  useEffect(() => {
    tokenRef.current = accessToken
  }, [accessToken])

  const listen = useCallback((client: Client, destination: string) => {
    subscriptions.current.set(
      destination,
      client.subscribe(destination, (frame) => {
        const body: unknown = JSON.parse(frame.body)
        handlers.current.get(destination)?.forEach((handler) => handler(body))
      })
    )
  }, [])

  useEffect(() => {
    if (!userId) return

    let isFirstConnect = true
    const client = new Client({ brokerURL: WS_URL, reconnectDelay: 5000 })
    clientRef.current = client

    client.beforeConnect = async () => {
      if (!isFirstConnect) {
        try {
          const token = await refreshAccessToken()
          if (!token) {
            void client.deactivate()
            return
          }
          tokenRef.current = token
        } catch {}
      }
      isFirstConnect = false
      client.connectHeaders = { Authorization: `Bearer ${tokenRef.current}` }
    }

    client.onConnect = () => {
      subscriptions.current.clear()
      for (const destination of handlers.current.keys()) {
        listen(client, destination)
      }
      setConnectionCount((count) => count + 1)
      setIsConnected(true)
    }
    client.onWebSocketClose = () => setIsConnected(false)

    client.activate()

    return () => {
      clientRef.current = null
      subscriptions.current.clear()
      setIsConnected(false)
      void client.deactivate()
    }
  }, [userId, listen])

  const subscribe = useCallback(
    (destination: string, handler: Handler) => {
      const existing = handlers.current.get(destination)
      if (existing) {
        existing.add(handler)
      } else {
        handlers.current.set(destination, new Set([handler]))
        const client = clientRef.current
        if (client?.connected) listen(client, destination)
      }

      return () => {
        const current = handlers.current.get(destination)
        current?.delete(handler)
        if (current?.size) return
        handlers.current.delete(destination)
        if (clientRef.current?.connected) {
          subscriptions.current.get(destination)?.unsubscribe()
        }
        subscriptions.current.delete(destination)
      }
    },
    [listen]
  )

  const publish = useCallback((destination: string, body: unknown) => {
    const client = clientRef.current
    if (!client?.connected) return false
    client.publish({ destination, body: JSON.stringify(body) })
    return true
  }, [])

  const value = useMemo(
    () => ({ connectionCount, isConnected, subscribe, publish }),
    [connectionCount, isConnected, subscribe, publish]
  )

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  )
}

export function useRealtime() {
  const context = useContext(RealtimeContext)
  if (!context) {
    throw new Error("useRealtime must be used within RealtimeProvider.")
  }
  return context
}
