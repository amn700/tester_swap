"use client"

import { useAuth } from "@/components/auth-provider"

import { ProfileSection } from "./_components/profile-section"

export default function ProfileSettingsPage() {
  const { accessToken, currentUser } = useAuth()
  if (!accessToken || !currentUser) return null

  return (
    <ProfileSection
      key={currentUser.id}
      user={currentUser}
      accessToken={accessToken}
    />
  )
}
