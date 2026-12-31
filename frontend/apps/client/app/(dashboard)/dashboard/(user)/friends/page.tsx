import type { Metadata } from "next"
import { Suspense } from "react"

import { FriendsView } from "./_components/friends-view"

export const metadata: Metadata = {
  title: "Friends",
}

export default function FriendsPage() {
  return (
    <Suspense>
      <FriendsView />
    </Suspense>
  )
}
