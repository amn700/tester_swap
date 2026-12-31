import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"

import { StatusScreen } from "@/app/_components/status/status-screen"
import { getSafeNextPath } from "@/lib/next-path"

export const metadata: Metadata = {
  title: "Email needed · SkillSwap",
}

export default async function EmailRequired({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { next } = await searchParams
  const nextPath = getSafeNextPath(typeof next === "string" ? next : null)

  return (
    <StatusScreen
      eyebrow="Sign-in stopped"
      title="Your email is private"
      description={
        <>
          SkillSwap needs an email address for your account, and GitHub didn’t
          share yours. To use GitHub, turn off “Keep my email addresses private”
          in its{" "}
          <a
            className="underline underline-offset-4"
            href="https://github.com/settings/emails"
            target="_blank"
            rel="noreferrer"
          >
            email settings
          </a>
          , choose a public email in your{" "}
          <a
            className="underline underline-offset-4"
            href="https://github.com/settings/profile"
            target="_blank"
            rel="noreferrer"
          >
            GitHub profile
          </a>
          , then sign in again. You can also sign up with an email and password.
        </>
      }
    >
      <Button
        nativeButton={false}
        render={<Link href={`/signin?next=${encodeURIComponent(nextPath)}`} />}
      >
        Back to sign in
      </Button>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link href={`/signup?next=${encodeURIComponent(nextPath)}`} />}
      >
        Sign up with email
      </Button>
    </StatusScreen>
  )
}
