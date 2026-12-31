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

import { toast } from "@workspace/ui/components/sonner"

import { useAuth } from "@/components/auth-provider"
import {
  addMySlot,
  changeMySlot,
  deleteMySlot,
  getMySlots,
  type MySlot,
} from "@/lib/calendar-api"
import { rememberLocalChange } from "@/lib/local-changes"

import { formatDateTimeRange } from "../../dashboard/_components/home-data"

type AvailabilityContextValue = {
  slots: MySlot[] | null
  error: unknown
  reload: () => Promise<void>
  addSlot: (startsAt: string, endsAt: string) => Promise<MySlot>
  changeSlot: (slot: MySlot, startsAt: string, endsAt: string) => Promise<MySlot>
  moveSlot: (slot: MySlot, startsAt: string, endsAt: string) => Promise<MySlot>
  removeSlot: (slot: MySlot) => Promise<void>
}

const AvailabilityContext = createContext<AvailabilityContextValue | null>(null)

export function AvailabilityProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { accessToken } = useAuth()
  const signedIn = accessToken !== null
  const [slots, setSlots] = useState<MySlot[] | null>(null)
  const [error, setError] = useState<unknown>(null)
  const tokenRef = useRef(accessToken)
  const latestLoad = useRef(0)

  useEffect(() => {
    tokenRef.current = accessToken
  }, [accessToken])

  const reload = useCallback(async () => {
    const load = ++latestLoad.current
    try {
      const next = await getMySlots(tokenRef.current)
      if (load !== latestLoad.current) return
      setSlots(next)
      setError(null)
    } catch (loadError) {
      if (load === latestLoad.current) setError(loadError)
    }
  }, [])

  useEffect(() => {
    if (signedIn) void reload()
  }, [signedIn, reload])

  const value = useMemo<AvailabilityContextValue>(() => {
    async function change<T>(action: () => Promise<T>): Promise<T> {
      try {
        return await action()
      } finally {
        await reload()
      }
    }

    function replaced(old: MySlot, added: MySlot) {
      rememberLocalChange(old.id)
      rememberLocalChange(added.id)
      toast.success(`Moved to ${formatDateTimeRange(added.startsAt, added.endsAt)}`)
      return added
    }

    return {
      slots,
      error,
      reload,
      addSlot: (startsAt, endsAt) =>
        change(async () => {
          const added = await addMySlot(startsAt, endsAt, tokenRef.current)
          rememberLocalChange(added.id)
          toast.success(`Opened ${formatDateTimeRange(added.startsAt, added.endsAt)}`)
          return added
        }),
      changeSlot: (slot, startsAt, endsAt) =>
        change(async () =>
          replaced(
            slot,
            await changeMySlot(slot, startsAt, endsAt, tokenRef.current)
          )
        ),
      moveSlot: async (slot, startsAt, endsAt) => {
        const showTimes = (times: Pick<MySlot, "startsAt" | "endsAt">) =>
          setSlots(
            (current) =>
              current?.map((item) =>
                item.id === slot.id ? { ...item, ...times } : item
              ) ?? null
          )
        latestLoad.current++
        showTimes({ startsAt, endsAt })
        try {
          return replaced(
            slot,
            await changeMySlot(slot, startsAt, endsAt, tokenRef.current)
          )
        } catch (moveError) {
          showTimes({ startsAt: slot.startsAt, endsAt: slot.endsAt })
          throw moveError
        } finally {
          await reload()
        }
      },
      removeSlot: (slot) =>
        change(async () => {
          await deleteMySlot(slot.id, tokenRef.current)
          rememberLocalChange(slot.id)
          toast.success(`Removed ${formatDateTimeRange(slot.startsAt, slot.endsAt)}`)
        }),
    }
  }, [slots, error, reload])

  return (
    <AvailabilityContext.Provider value={value}>
      {children}
    </AvailabilityContext.Provider>
  )
}

export function useAvailability() {
  const context = useContext(AvailabilityContext)
  if (!context) {
    throw new Error("useAvailability must be used within AvailabilityProvider.")
  }
  return context
}
