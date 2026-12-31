"use client"

import { Card, CardContent } from "@workspace/ui/components/card"

import { useAuth } from "@/components/auth-provider"

import { ProfileCard } from "../_components/profile-card"

export default function ProfilePage() {
  const { accessToken, currentUser, isLoading } = useAuth()

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        <p className="text-muted-foreground">Your public profile.</p>
      </div>

      {currentUser ? (
        <ProfileCard user={currentUser} />
      ) : (
        <Card>
          <CardContent>
            {isLoading || accessToken ? (
              <p role="status">Loading your profile…</p>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
