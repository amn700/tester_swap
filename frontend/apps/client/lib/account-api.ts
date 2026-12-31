import { apiRequest, apiRequestNoContent } from "./api-client"

export interface TotpEnrolment {
  secret: string
  otpAuthUri: string
}

export function startTwoFactorEnrolment(password: string, accessToken: string) {
  return apiRequest<TotpEnrolment>("/account/2fa/enroll", {
    accessToken,
    method: "POST",
    json: { password },
  })
}

export function confirmTwoFactor(code: string, accessToken: string) {
  return apiRequestNoContent("/account/2fa/confirm", {
    accessToken,
    method: "POST",
    json: { code },
  })
}

export function disableTwoFactor(password: string, accessToken: string) {
  return apiRequestNoContent("/account/2fa", {
    accessToken,
    method: "DELETE",
    json: { password },
  })
}

export function changePassword(
  currentPassword: string,
  newPassword: string,
  accessToken: string
) {
  return apiRequestNoContent("/account/password", {
    accessToken,
    method: "POST",
    json: { currentPassword, newPassword },
  })
}
