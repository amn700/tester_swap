"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldSeparator } from "@workspace/ui/components/field"
import AuthField from "../_shared/components/auth-field"
import AuthLayout from "../_shared/components/auth-layout"
import AuthSwitchLink from "../_shared/components/auth-switch-link"
import OauthGroup from "../_shared/components/oauth-group"
import { AuthClientError } from "@/lib/auth-client"
import { getPostSignInPath } from "@/lib/next-path"
import { useAuth } from "@/components/auth-provider"

const FIELDS = ["email", "username", "password", "confirmPassword"] as const
type FieldName = (typeof FIELDS)[number]
type FieldErrors = Partial<Record<FieldName, string>>

const INVALID_MESSAGES: FieldErrors = {
  email: "Enter a valid email address.",
  username:
    "Username must be 3–50 characters and use letters, numbers, dots, underscores or hyphens.",
  password: "Password must be 8–72 characters.",
}

function getFieldErrors(error: unknown): FieldErrors {
  if (!(error instanceof AuthClientError)) return {}
  if (error.code === "USERNAME_TAKEN") {
    return { username: "That username is already taken." }
  }
  if (error.code === "EMAIL_TAKEN") {
    return { email: "An account already uses that email." }
  }
  if (error.code !== "VALIDATION_FAILED") return {}

  const refused = new Set(error.fieldErrors?.map(({ field }) => field))
  const errors: FieldErrors = {}
  for (const name of FIELDS) {
    if (refused.has(name)) errors[name] = INVALID_MESSAGES[name]
  }
  return errors
}

export default function Page() {
  const router = useRouter()
  const { accessToken, isLoading, register } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isLoading && accessToken) router.replace(getPostSignInPath())
  }, [accessToken, isLoading, router])

  function showFieldErrors(form: HTMLFormElement, errors: FieldErrors) {
    setFieldErrors(errors)
    const first = FIELDS.find((name) => errors[name])
    if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
  }

  function clearFieldErrors(...names: FieldName[]) {
    setFieldErrors((current) => {
      if (!names.some((name) => current[name])) return current
      const next = { ...current }
      for (const name of names) delete next[name]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    const form = event.currentTarget
    const formData = new FormData(form)
    const username = String(formData.get("username") ?? "").trim()
    const email = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    const confirmPassword = String(formData.get("confirmPassword") ?? "")
    if (password !== confirmPassword) {
      showFieldErrors(form, { confirmPassword: "Passwords do not match." })
      return
    }

    setIsSubmitting(true)
    try {
      await register(username, email, password)
      router.replace(getPostSignInPath())
    } catch (submitError) {
      const nextErrors = getFieldErrors(submitError)
      if (Object.keys(nextErrors).length > 0) {
        showFieldErrors(form, nextErrors)
      } else {
        setError(
          submitError instanceof Error
            ? submitError.message
            : "Could not create your account. Try again."
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      image={{
        src: "/signup.svg",
        alt: "",
      }}
      form={{ onSubmit: handleSubmit }}
    >
      <Field>
        <h1 className="text-2xl font-bold tracking-tight">Create an account</h1>
        <p className="text-muted-foreground">
          Teach what you know and learn what you love.
        </p>
      </Field>
      <AuthField
        label="Email"
        id="email"
        name="email"
        error={fieldErrors.email}
        onChange={() => clearFieldErrors("email")}
        type="email"
        autoComplete="email"
        maxLength={255}
        placeholder="me@example.com"
        required
      />
      <AuthField
        label="Username"
        id="username"
        name="username"
        error={fieldErrors.username}
        onChange={() => clearFieldErrors("username")}
        type="text"
        autoComplete="username"
        minLength={3}
        maxLength={50}
        pattern={"[A-Za-z0-9._\\-]+"}
        placeholder="crazyname"
        required
      />
      <AuthField
        label="Password"
        id="password"
        name="password"
        error={fieldErrors.password}
        onChange={() => clearFieldErrors("password", "confirmPassword")}
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={72}
        placeholder="Password"
        required
      />
      <AuthField
        label="Confirm password"
        id="confirm-password"
        name="confirmPassword"
        error={fieldErrors.confirmPassword}
        onChange={() => clearFieldErrors("confirmPassword")}
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={72}
        placeholder="Confirm password"
        required
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Creating account…" : "Create account"}
      </Button>
      <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
        Or continue with
      </FieldSeparator>
      <OauthGroup />
      <div className="">
        Already have an account?{" "}
        <AuthSwitchLink href="/signin">Sign in</AuthSwitchLink>
      </div>
    </AuthLayout>
  )
}
