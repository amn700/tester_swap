"use client"

import { useEffect, useSyncExternalStore } from "react"
import { Card, CardContent } from "@workspace/ui/components/card"
import { FieldDescription, FieldGroup } from "@workspace/ui/components/field"
import { FlowFieldBackground } from "@workspace/ui/components/flow-field-background"
import { Logo } from "@workspace/ui/components/skillswap-logo"
import { cn } from "@workspace/ui/lib/utils"
import Link from "next/link"

const FORM_FIELDS = ["email", "username", "password", "confirmPassword", "code"]

const subscribeToNothing = () => () => {}
const isHydrated = () => true
const notHydratedOnServer = () => false

type AuthWrapperProps = {
  image?: React.ComponentProps<"img">
  form?: React.ComponentProps<"form">
  children?: React.ReactNode
} & React.ComponentProps<"div">

export default function AuthLayout({
  children,
  className,
  image,
  form,
  ...props
}: AuthWrapperProps) {
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    isHydrated,
    notHydratedOnServer
  )

  useEffect(() => {
    const url = new URL(window.location.href)
    const leaked = FORM_FIELDS.filter((name) => url.searchParams.has(name))
    if (leaked.length === 0) return
    for (const name of leaked) url.searchParams.delete(name)
    window.history.replaceState(window.history.state, "", url)
  }, [])

  return (
    <div className="relative isolate flex min-h-svh flex-col items-center justify-center bg-background p-6 md:p-10">
      <FlowFieldBackground className="fixed z-0" />
      <div className="relative z-10 w-full max-w-sm md:max-w-4xl">
        <div className={cn("flex flex-col gap-6", className)} {...props}>
          <Card className="overflow-hidden p-0">
            <CardContent className="grid p-0 md:grid-cols-2">
              <form method="post" {...form}>
                <fieldset
                  disabled={!hydrated}
                  aria-busy={!hydrated}
                  className="m-0 min-w-0 border-0 p-0"
                >
                  <FieldGroup className="p-6 md:p-8">
                    <Link
                      aria-label="SkillSwap home"
                      className="w-fit rounded-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                      href="/"
                    >
                      <Logo className="text-2xl" />
                    </Link>
                    {children}
                  </FieldGroup>
                </fieldset>
              </form>
              <div className="relative hidden bg-muted md:block">
                <img
                  {...image}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
            </CardContent>
          </Card>
          <FieldDescription className="px-6 text-center">
            By continuing, you agree to the SkillSwap{" "}
            <Link href="/terms" target="_blank">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank">
              Privacy Policy
            </Link>
            .
          </FieldDescription>
        </div>
      </div>
    </div>
  )
}
