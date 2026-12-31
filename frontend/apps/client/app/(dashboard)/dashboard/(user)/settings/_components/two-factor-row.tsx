"use client"

import { useState, type FormEvent } from "react"
import QRCode from "react-qr-code"
import { toast } from "@workspace/ui/components/sonner"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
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

import { useAuth } from "@/components/auth-provider"
import {
  confirmTwoFactor,
  disableTwoFactor,
  startTwoFactorEnrolment,
  type TotpEnrolment,
} from "@/lib/account-api"
import { ApiError } from "@/lib/api-client"
import type { CurrentUser } from "@/lib/user-api"

import { errorMessage } from "./error-message"
import { SettingRow } from "./settings-layout"

function StartDialog({
  accessToken,
  onClose,
  onStarted,
}: {
  accessToken: string
  onClose: () => void
  onStarted: (enrolment: TotpEnrolment) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [noPassword, setNoPassword] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    const password = String(
      new FormData(event.currentTarget).get("password") ?? ""
    )
    try {
      onStarted(await startTwoFactorEnrolment(password, accessToken))
    } catch (submitError) {
      if (
        submitError instanceof ApiError &&
        submitError.code === "PASSWORD_NOT_SET"
      ) {
        setNoPassword(true)
      } else {
        setError(
          errorMessage(submitError, "Couldn't start the setup. Try again.")
        )
      }
      setBusy(false)
    }
  }

  if (noPassword) {
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Not available for this account</DialogTitle>
            <DialogDescription>
              You sign in with Google or GitHub, so there is no SkillSwap
              password to protect. Turn on two-factor authentication in your
              Google or GitHub account instead.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={onClose}>
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm your password</DialogTitle>
          <DialogDescription>
            Enter your SkillSwap password to set up two-factor authentication.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field className="gap-1">
            <FieldLabel htmlFor="enrol-password">Password</FieldLabel>
            <Input
              id="enrol-password"
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={72}
              required
            />
            <FieldDescription>
              Signed up with Google or GitHub and never set a password? Turn on
              two-factor authentication with them instead.
            </FieldDescription>
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Checking…" : "Continue"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EnrolDialog({
  enrolment,
  accessToken,
  onClose,
  onEnabled,
}: {
  enrolment: TotpEnrolment
  accessToken: string
  onClose: () => void
  onEnabled: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    const code = String(
      new FormData(event.currentTarget).get("code") ?? ""
    ).trim()
    try {
      await confirmTwoFactor(code, accessToken)
      onEnabled()
    } catch (submitError) {
      setError(errorMessage(submitError, "Couldn't check the code. Try again."))
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set up two-factor authentication</DialogTitle>
          <DialogDescription>
            Scan the QR code with an authenticator app, then enter the 6-digit
            code it shows.
          </DialogDescription>
        </DialogHeader>

        <div className="mx-auto rounded-lg border bg-white p-3">
          <QRCode
            value={enrolment.otpAuthUri}
            size={176}
            bgColor="#ffffff"
            fgColor="#000000"
            title="QR code for setting up two-factor authentication"
          />
        </div>

        <Field className="gap-1">
          <FieldLabel htmlFor="totp-secret">Setup key</FieldLabel>
          <Input
            id="totp-secret"
            value={enrolment.secret}
            readOnly
            className="font-mono"
            onFocus={(event) => event.currentTarget.select()}
          />
          <FieldDescription>
            Can&apos;t scan? Type this key into your app, or{" "}
            <a href={enrolment.otpAuthUri}>open it in your authenticator app</a>{" "}
            on this device.
          </FieldDescription>
        </Field>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field className="gap-1">
            <FieldLabel htmlFor="totp-code">6-digit code</FieldLabel>
            <Input
              id="totp-code"
              name="code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder="123456"
              required
            />
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Checking…" : "Turn on"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function DisableDialog({
  accessToken,
  onClose,
  onDisabled,
}: {
  accessToken: string
  onClose: () => void
  onDisabled: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    const password = String(
      new FormData(event.currentTarget).get("password") ?? ""
    )
    try {
      await disableTwoFactor(password, accessToken)
      onDisabled()
    } catch (submitError) {
      setError(errorMessage(submitError, "Couldn't turn it off. Try again."))
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Turn off two-factor authentication?</DialogTitle>
          <DialogDescription>
            Signing in will only need your password. Enter it to confirm.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field className="gap-1">
            <FieldLabel htmlFor="disable-password">Password</FieldLabel>
            <Input
              id="disable-password"
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={72}
              required
            />
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={busy}>
              {busy ? "Turning off…" : "Turn off"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function TwoFactorRow({
  user,
  accessToken,
}: {
  user: CurrentUser
  accessToken: string
}) {
  const { updateCurrentUser } = useAuth()
  const [enrolment, setEnrolment] = useState<TotpEnrolment | null>(null)
  const [disabling, setDisabling] = useState(false)
  const [starting, setStarting] = useState(false)
  const enabled = user.twoFactorEnabled

  function setEnabled(twoFactorEnabled: boolean) {
    updateCurrentUser({ ...user, twoFactorEnabled })
    setEnrolment(null)
    setDisabling(false)
    toast.success(
      twoFactorEnabled
        ? "Two-factor authentication is on."
        : "Two-factor authentication is off."
    )
  }

  return (
    <SettingRow
      title={enabled ? "On" : "Off"}
      description={
        enabled
          ? "Signing in asks for a code from your authenticator app."
          : "Turn it on so a stolen password alone can't get into your account."
      }
    >
      {enabled ? (
        <Button
          variant="ghost"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => setDisabling(true)}
        >
          Turn off
        </Button>
      ) : (
        <Button onClick={() => setStarting(true)}>Set up</Button>
      )}

      {starting && (
        <StartDialog
          accessToken={accessToken}
          onClose={() => setStarting(false)}
          onStarted={(started) => {
            setStarting(false)
            setEnrolment(started)
          }}
        />
      )}
      {enrolment && (
        <EnrolDialog
          enrolment={enrolment}
          accessToken={accessToken}
          onClose={() => setEnrolment(null)}
          onEnabled={() => setEnabled(true)}
        />
      )}
      {disabling && (
        <DisableDialog
          accessToken={accessToken}
          onClose={() => setDisabling(false)}
          onDisabled={() => setEnabled(false)}
        />
      )}
    </SettingRow>
  )
}
