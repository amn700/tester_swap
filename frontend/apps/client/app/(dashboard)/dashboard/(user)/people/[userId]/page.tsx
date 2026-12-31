import type { Metadata } from "next"

import { PersonProfile } from "./_components/person-profile"

export const metadata: Metadata = {
  title: "Member profile",
}

export default async function PersonPage({
  params,
}: {
  params: Promise<{ userId: string }>
}) {
  const { userId } = await params

  return <PersonProfile key={userId} userId={userId} />
}
