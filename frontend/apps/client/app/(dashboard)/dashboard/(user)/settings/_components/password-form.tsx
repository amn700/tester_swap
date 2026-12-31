"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { useAuth } from "@/components/auth-provider"
import { changePassword } from "@/lib/account-api"
import { ApiError } from "@/lib/api-client"

import { errorMessage } from "./error-message"

type PasswordFieldName = "current" | "confirm"
type PasswordError = { message: string; field?: PasswordFieldName }

function passwordError(error: unknown): PasswordError {
  if (error instanceof ApiError) {
    if (error.code === "INVALID_CREDENTIALS") {
      return {
        message: "Your current password is incorrect.",
        field: "current",
      }
    }
    if (error.code === "PASSWORD_NOT_SET") {
      return {
        message:
          "You sign in with Google or GitHub, so this account has no password to change.",
      }
    }
  }
  return {
    message: errorMessage(error, "Couldn't change your password. Try again."),
  }
}

export function PasswordForm({
  email,
  accessToken,
}: {
  email: string
  accessToken: string
}) {
  const { logout } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<PasswordError | null>(null)
  const [changed, setChanged] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const newPassword = String(data.get("newPassword") ?? "")
    if (newPassword !== data.get("confirmPassword")) {
      setError({
        message: "The new passwords don't match.",
        field: "confirm",
      })
      return
    }

    setError(null)
    setBusy(true)
    try {
      await changePassword(
        String(data.get("currentPassword") ?? ""),
        newPassword,
        accessToken
      )
      form.reset()
      setChanged(true)
    } catch (submitError) {
      setError(passwordError(submitError))
    } finally {
      setBusy(false)
    }
  }

  const errorProps = (field: PasswordFieldName) =>
    error?.field === field
      ? { "aria-invalid": true, "aria-describedby": "password-error" }
      : {}

  function signInAgain() {
    logout().catch(() => {})
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-4">
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={email}
          readOnly
          hidden
        />
        <Field className="gap-1.5">
          <FieldLabel htmlFor="current-password">Current password</FieldLabel>
          <Input
            id="current-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            {...errorProps("current")}
            maxLength={72}
            required
          />
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="new-password">New password</FieldLabel>
          <Input
            id="new-password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            aria-describedby="new-password-hint"
            required
          />
          <FieldDescription id="new-password-hint">
            8 to 72 characters.
          </FieldDescription>
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="confirm-password">
            Confirm new password
          </FieldLabel>
          <Input
            id="confirm-password"
            name="confirmPassword"
            {...errorProps("confirm")}
            type="password"
            autoComplete="new-password"
            maxLength={72}
            required
          />
        </Field>
        {error && <FieldError id="password-error">{error.message}</FieldError>}
        <Button type="submit" disabled={busy} className="self-start">
          {busy ? "Updating…" : "Update password"}
        </Button>
      </form>

      {changed && (
        <Dialog open onOpenChange={(open) => !open && signInAgain()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Password changed</DialogTitle>
              <DialogDescription>
                Sign in again with your new password to continue.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={signInAgain}>Sign in again</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
