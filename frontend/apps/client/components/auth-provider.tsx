"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

import {
  announceSignOut,
  authRequest,
  isNoAnswer,
  refreshAccessToken,
  setAccessToken,
  subscribeToAccessToken,
  subscribeToSignOut,
  type AuthResponse,
} from "@/lib/auth-client"
import { clearLessonDrafts } from "@/lib/lesson-draft"
import { getCurrentUser, type CurrentUser } from "@/lib/user-api"

type LoginResult =
  | { twoFactorRequired: true; challengeToken: string }
  | { twoFactorRequired: false }

type AuthContextValue = {
  accessToken: string | null
  currentUser: CurrentUser | null
  updateCurrentUser: (user: CurrentUser) => void
  isLoading: boolean
  isUnreachable: boolean
  retrySession: () => void
  login: (email: string, password: string) => Promise<LoginResult>
  register: (username: string, email: string, password: string) => Promise<void>
  completeTwoFactor: (challengeToken: string, code: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function requireAccessToken(response: AuthResponse) {
  if (!response.accessToken) {
    throw new Error(
      "The authentication service did not return an access token."
    )
  }
  setAccessToken(response.accessToken)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessTokenState, setAccessTokenState] = useState<string | null>(null)
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUnreachable, setIsUnreachable] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(
    () =>
      subscribeToAccessToken((token) => {
        setAccessTokenState(token)
      }),
    []
  )

  useEffect(() => subscribeToSignOut(() => setAccessToken(null)), [])

  useEffect(() => {
    let active = true
    refreshAccessToken()
      .catch((error: unknown) => {
        if (active) setIsUnreachable(isNoAnswer(error))
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [attempt])

  const retrySession = useCallback(() => {
    setIsUnreachable(false)
    setIsLoading(true)
    setAttempt((current) => current + 1)
  }, [])

  useEffect(() => {
    if (!accessTokenState) {
      setCurrentUser(null)
      return
    }

    const controller = new AbortController()
    getCurrentUser(accessTokenState, controller.signal)
      .then(setCurrentUser)
      .catch(() => {
        if (!controller.signal.aborted) {
          setCurrentUser(null)
        }
      })
    return () => controller.abort()
  }, [accessTokenState])

  const login = useCallback(async (email: string, password: string) => {
    const response = await authRequest<AuthResponse>("login", {
      email,
      password,
    })
    if (response.twoFactorRequired) {
      if (!response.challengeToken) {
        throw new Error(
          "The authentication service did not return a 2FA challenge."
        )
      }
      return {
        twoFactorRequired: true as const,
        challengeToken: response.challengeToken,
      }
    }

    requireAccessToken(response)
    return { twoFactorRequired: false as const }
  }, [])

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      await authRequest("register", {
        username,
        email,
        password,
      })
      const result = await login(email, password)
      if (result.twoFactorRequired) {
        throw new Error(
          "Account created. Sign in to finish setting up two-factor authentication."
        )
      }
    },
    [login]
  )

  const completeTwoFactor = useCallback(
    async (challengeToken: string, code: string) => {
      const response = await authRequest<AuthResponse>("2fa", {
        challengeToken,
        code,
      })
      requireAccessToken(response)
    },
    []
  )

  const logout = useCallback(async () => {
    try {
      await authRequest<void>("logout", {})
    } finally {
      setAccessToken(null)
      announceSignOut()
      clearLessonDrafts()
    }
  }, [])

  const value = useMemo(
    () => ({
      accessToken: accessTokenState,
      currentUser,
      updateCurrentUser: setCurrentUser,
      isLoading,
      isUnreachable,
      retrySession,
      login,
      register,
      completeTwoFactor,
      logout,
    }),
    [
      accessTokenState,
      currentUser,
      isLoading,
      isUnreachable,
      retrySession,
      login,
      register,
      completeTwoFactor,
      logout,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.")
  }
  return context
}
