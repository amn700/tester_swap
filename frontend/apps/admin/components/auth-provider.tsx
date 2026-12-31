"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

import { apiRequest } from "@/lib/api-client"
import {
  authRequest,
  refreshAccessToken,
  setAccessToken,
  subscribeToAccessToken,
  type AuthResponse,
} from "@/lib/auth-client"

export type StaffRole = "ADMIN" | "MODERATOR"

export type Staff = {
  id: string
  username: string
  displayName: string
  email: string
  role: StaffRole
}

type Me = Omit<Staff, "role"> & { role: "USER" | StaffRole }

type LoginResult =
  | { twoFactorRequired: true; challengeToken: string }
  | { twoFactorRequired: false }

export class NotStaffError extends Error {
  constructor() {
    super("This account has no access to the admin app.")
    this.name = "NotStaffError"
  }
}

type AuthContextValue = {
  accessToken: string | null
  staff: Staff | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<LoginResult>
  completeTwoFactor: (challengeToken: string, code: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function isStaff(me: Me): me is Staff {
  return me.role === "ADMIN" || me.role === "MODERATOR"
}

async function endSession() {
  try {
    await authRequest<void>("logout", {})
  } finally {
    setAccessToken(null)
  }
}

async function admit(token: string): Promise<Staff> {
  const me = await apiRequest<Me>("/users/me", { accessToken: token })
  if (!isStaff(me)) {
    await endSession()
    throw new NotStaffError()
  }
  return me
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessTokenState] = useState<string | null>(null)
  const [staff, setStaff] = useState<Staff | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(
    () =>
      subscribeToAccessToken((token) => {
        setAccessTokenState(token)
        if (!token) setStaff(null)
      }),
    []
  )

  useEffect(() => {
    let active = true
    refreshAccessToken()
      .then((token) => (token ? admit(token) : null))
      .then((member) => {
        if (active) setStaff(member)
      })
      .catch(() => {
        if (active) setStaff(null)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const finishSignIn = useCallback(async (response: AuthResponse) => {
    if (!response.accessToken) {
      throw new Error("Signing in didn’t finish. Try again.")
    }
    setAccessToken(response.accessToken)
    setStaff(await admit(response.accessToken))
  }, [])

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      const response = await authRequest<AuthResponse>("login", {
        email,
        password,
      })
      if (response.twoFactorRequired) {
        if (!response.challengeToken) {
          throw new Error("Signing in didn’t finish. Try again.")
        }
        return { twoFactorRequired: true, challengeToken: response.challengeToken }
      }
      await finishSignIn(response)
      return { twoFactorRequired: false }
    },
    [finishSignIn]
  )

  const completeTwoFactor = useCallback(
    async (challengeToken: string, code: string) => {
      const response = await authRequest<AuthResponse>("2fa", {
        challengeToken,
        code,
      })
      await finishSignIn(response)
    },
    [finishSignIn]
  )

  const logout = useCallback(async () => {
    await endSession()
  }, [])

  const value = useMemo(
    () => ({ accessToken, staff, isLoading, login, completeTwoFactor, logout }),
    [accessToken, staff, isLoading, login, completeTwoFactor, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider.")
  return context
}
