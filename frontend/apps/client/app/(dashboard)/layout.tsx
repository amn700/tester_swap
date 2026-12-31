import { Suspense } from "react"

import { RequireAuth } from "@/components/require-auth"

import { LoadingScreen } from "../_components/status/status-screen"

import { AppToaster } from "./_shared/components/app-toaster"
import { CompletedBookingReviewRedirect } from "./_shared/components/completed-booking-review-redirect"
import { DirectMessagesProvider } from "./_shared/components/direct-messages-provider"
import { FriendsProvider } from "./_shared/components/friends-provider"
import { NotificationsProvider } from "./_shared/components/notifications-provider"
import { RealtimeProvider } from "./_shared/components/realtime-provider"

export default function SignedInLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <RequireAuth>
        <RealtimeProvider>
          <NotificationsProvider>
            <CompletedBookingReviewRedirect />
            <FriendsProvider>
              <DirectMessagesProvider>{children}</DirectMessagesProvider>
            </FriendsProvider>
            <AppToaster />
          </NotificationsProvider>
        </RealtimeProvider>
      </RequireAuth>
    </Suspense>
  )
}
