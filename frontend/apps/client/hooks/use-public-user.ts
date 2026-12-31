import { useEffect, useState } from "react"

import { useAuth } from "@/components/auth-provider"
import { getPublicUser, type PublicUser } from "@/lib/user-api"

const requests = new Map<string, Promise<PublicUser>>()

function requestUser(userId: string, accessToken: string) {
  const known = requests.get(userId)
  if (known) return known

  const request = getPublicUser(userId, accessToken)
  requests.set(userId, request)
  request.catch(() => requests.delete(userId))
  return request
}

export function usePublicUser(userId: string | null): PublicUser | null {
  const { accessToken } = useAuth()
  const [user, setUser] = useState<PublicUser | null>(null)

  useEffect(() => {
    if (!userId || !accessToken) return

    let active = true
    requestUser(userId, accessToken)
      .then((next) => {
        if (active) setUser(next)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [userId, accessToken])

  return user?.id === userId ? user : null
}
