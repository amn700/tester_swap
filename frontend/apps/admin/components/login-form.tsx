"use client"

import "@/lib/zod-config"
import { zodResolver } from "@hookform/resolvers/zod"
import { LockKeyIcon } from "@phosphor-icons/react"
import * as React from "react"
import { Logo } from "@workspace/ui/components/skillswap-logo"
import { useRouter, useSearchParams } from "next/navigation"
import { useForm } from "react-hook-form"

import { NotStaffError, useAuth } from "@/components/auth-provider"
import { getSafeNextPath } from "@/lib/next-path"
import { AuthClientError } from "@/lib/auth-client"
import { z } from "zod"

import { cn } from "@workspace/ui/lib/utils"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

const loginSchema = z.object({
  email: z.string().email("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
})

function describeSignInError(error: unknown) {
  if (error instanceof NotStaffError) return error.message
  if (error instanceof AuthClientError) {
    if (error.code === "INVALID_CREDENTIALS") return "That email and password don’t match."
    if (error.code === "ACCOUNT_SUSPENDED") return "This account is suspended."
    if (error.code === "INVALID_TOTP_CODE") return "That code isn’t right. Try the current one."
    if (error.code === "INVALID_CHALLENGE") return "This sign-in took too long. Choose “Use another account” and start again."
    if (error.code === "NETWORK_ERROR" || error.code === "API_UNAVAILABLE") return "Couldn’t reach SkillSwap. Check your connection and try again."
    return error.message
  }
  return error instanceof Error ? error.message : "Signing in didn’t finish. Try again."
}

type LoginValues = z.infer<typeof loginSchema>

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [authError, setAuthError] = React.useState<string | null>(null)
  const [challengeToken, setChallengeToken] = React.useState<string | null>(null)
  const [code, setCode] = React.useState("")
  const [isVerifying, setIsVerifying] = React.useState(false)
  const { staff, isLoading, login, completeTwoFactor } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const destination = getSafeNextPath(searchParams.get("next"))

  React.useEffect(() => {
    if (!isLoading && staff) router.replace(destination)
  }, [isLoading, staff, router, destination])
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  async function onSubmit(values: LoginValues) {
    setAuthError(null)
    try {
      const result = await login(values.email.trim(), values.password)
      if (result.twoFactorRequired) {
        setChallengeToken(result.challengeToken)
        setCode("")
      }
    } catch (error) {
      setAuthError(describeSignInError(error))
    }
  }

  async function onVerify(event: React.FormEvent) {
    event.preventDefault()
    if (!challengeToken) return
    setAuthError(null)
    setIsVerifying(true)
    try {
      await completeTwoFactor(challengeToken, code.trim())
    } catch (error) {
      setAuthError(describeSignInError(error))
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <div className={cn("flex w-full flex-col gap-4", className)} {...props}>
      <Card className="gap-0 border-border/60 p-0 shadow-xl shadow-black/5 dark:shadow-black/30">
        <CardContent className="p-7 sm:p-10">
          <div className="mb-8 flex items-center gap-2.5">
            <Logo className="text-[28px]" />
            <Badge variant="secondary">Staff</Badge>
          </div>

          {challengeToken ? (
            <form onSubmit={(event) => void onVerify(event)} noValidate>
              <FieldGroup className="gap-6">
                <div className="flex flex-col gap-1.5">
                  <h1 className="text-3xl font-semibold tracking-tight">Enter your code</h1>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Open your authenticator app and enter the 6-digit code for SkillSwap.
                  </p>
                </div>
                <Field>
                  <FieldLabel htmlFor="code">Verification code</FieldLabel>
                  <Input
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                    className="h-11 text-base tracking-[0.3em]"
                    autoFocus
                  />
                </Field>
                {authError && (
                  <p role="alert" className="text-sm text-destructive">
                    {authError}
                  </p>
                )}
                <div className="flex flex-col gap-2">
                  <Button type="submit" disabled={isVerifying || code.length !== 6} className="h-11 text-sm">
                    {isVerifying ? "Checking…" : "Verify and sign in"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setChallengeToken(null)
                      setAuthError(null)
                    }}
                  >
                    Use another account
                  </Button>
                </div>
              </FieldGroup>
            </form>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FieldGroup className="gap-6">
                <div className="flex flex-col gap-1.5">
                  <h1 className="text-3xl font-semibold tracking-tight text-balance">Sign in to the admin console</h1>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Review reports, manage members and keep an eye on how SkillSwap is doing.
                  </p>
                </div>
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="username"
                    className="h-11 text-sm"
                    aria-invalid={Boolean(errors.email)}
                    {...register("email")}
                  />
                  {errors.email && <FieldDescription className="text-destructive">{errors.email.message}</FieldDescription>}
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    className="h-11 text-sm"
                    aria-invalid={Boolean(errors.password)}
                    {...register("password")}
                  />
                  {errors.password && <FieldDescription className="text-destructive">{errors.password.message}</FieldDescription>}
                </Field>
                {authError && (
                  <p role="alert" className="text-sm text-destructive">
                    {authError}
                  </p>
                )}
                <Button type="submit" disabled={isSubmitting} className="h-11 text-sm">
                  {isSubmitting ? "Signing in…" : "Sign in"}
                </Button>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
      <p className="flex items-center justify-center gap-2 px-4 text-center text-xs text-muted-foreground">
        <LockKeyIcon aria-hidden className="size-3.5 shrink-0" />
        Only moderator and admin accounts can sign in here.
      </p>
    </div>
  )
}
