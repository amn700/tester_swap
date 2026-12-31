"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import AuthLayout from "../_shared/components/auth-layout"
import AuthField from "../_shared/components/auth-field"
import { Field, FieldSeparator } from "@workspace/ui/components/field"
import { Button } from "@workspace/ui/components/button"
import AuthSwitchLink from "../_shared/components/auth-switch-link"
import OauthGroup from "../_shared/components/oauth-group"
import { AuthClientError } from "@/lib/auth-client"
import { getPostSignInPath } from "@/lib/next-path"
import { useAuth } from "@/components/auth-provider"

export default function Page() {
  const router = useRouter()
  const { accessToken, isLoading, login, completeTwoFactor } = useAuth()
  const [challengeToken, setChallengeToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isLoading && accessToken) router.replace(getPostSignInPath())
  }, [accessToken, isLoading, router])

  useEffect(() => {
    const result = new URLSearchParams(window.location.hash.slice(1))
    const challenge = result.get("challengeToken")
    const refusal = result.get("error")
    if (!challenge && !refusal) return

    const url = new URL(window.location.href)
    url.hash = ""
    window.history.replaceState(window.history.state, "", url)
    if (challenge) {
      setChallengeToken(challenge)
    } else {
      setError(
        refusal === "ACCOUNT_SUSPENDED"
          ? "This account has been suspended."
          : refusal === "OAUTH_CANCELLED"
            ? "Sign-in was cancelled."
            : "Could not sign in with that account. Try again."
      )
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      if (challengeToken) {
        await completeTwoFactor(
          challengeToken,
          String(formData.get("code") ?? "").trim()
        )
      } else {
        const result = await login(
          String(formData.get("email") ?? "").trim(),
          String(formData.get("password") ?? "")
        )
        if (result.twoFactorRequired) {
          setChallengeToken(result.challengeToken)
          setIsSubmitting(false)
          return
        }
      }
      router.replace(getPostSignInPath())
    } catch (submitError) {
      if (
        challengeToken &&
        submitError instanceof AuthClientError &&
        submitError.code === "INVALID_CHALLENGE"
      ) {
        setChallengeToken(null)
      }
      setError(
        submitError instanceof AuthClientError &&
          submitError.code === "INVALID_CREDENTIALS"
          ? "Email or password is incorrect."
          : submitError instanceof Error
            ? submitError.message
            : "Could not sign in. Try again."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      image={{
        src: "/signin.svg",
        alt: "",
      }}
      form={{ onSubmit: handleSubmit }}
    >
      <Field>
        <h1 className="text-2xl font-bold tracking-tight">
          {challengeToken
            ? "Enter your verification code"
            : "Sign in to SkillSwap"}
        </h1>
      </Field>

      {challengeToken ? (
        <AuthField
          label="6-digit authenticator code"
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
          placeholder="123456"
          required
        />
      ) : (
        <>
          <AuthField
            label="Email"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={255}
            placeholder="me@example.com"
            required
          />
          <AuthField
            label="Password"
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={72}
            placeholder="Password"
            required
          />
        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Please wait…" : challengeToken ? "Verify" : "Sign in"}
      </Button>
      {challengeToken ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setChallengeToken(null)
            setError(null)
          }}
        >
          Back to sign in
        </Button>
      ) : (
        <>
          <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
            Or continue with
          </FieldSeparator>
          <OauthGroup />
          <div>
            Don&apos;t have an account yet?{" "}
            <AuthSwitchLink href="/signup">Create one!</AuthSwitchLink>
          </div>
        </>
      )}
    </AuthLayout>
  )
}
