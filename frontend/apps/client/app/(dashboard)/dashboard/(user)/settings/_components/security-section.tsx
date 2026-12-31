import type { CurrentUser } from "@/lib/user-api"

import { PasswordForm } from "./password-form"
import { SettingsList, SettingsSection } from "./settings-layout"
import { TwoFactorRow } from "./two-factor-row"

export function SecuritySection({
  user,
  accessToken,
}: {
  user: CurrentUser
  accessToken: string
}) {
  return (
    <>
      <SettingsSection
        id="two-factor"
        title="Two-factor authentication"
        description="A code from your phone, asked for after your password."
      >
        <SettingsList>
          <TwoFactorRow user={user} accessToken={accessToken} />
        </SettingsList>
      </SettingsSection>

      <SettingsSection
        id="password"
        title="Change password"
        description="You'll be signed out on every device, including this one."
      >
        <PasswordForm email={user.email} accessToken={accessToken} />
      </SettingsSection>
    </>
  )
}
