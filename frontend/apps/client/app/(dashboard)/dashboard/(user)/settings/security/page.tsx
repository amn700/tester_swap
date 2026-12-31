"use client"

import { useAuth } from "@/components/auth-provider"

import { SecuritySection } from "../_components/security-section"

export default function SecuritySettingsPage() {
  const { accessToken, currentUser } = useAuth()
  if (!accessToken || !currentUser) return null

  return <SecuritySection user={currentUser} accessToken={accessToken} />
}
