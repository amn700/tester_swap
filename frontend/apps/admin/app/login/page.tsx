import { Suspense } from "react"
import { FlowFieldBackground } from "@workspace/ui/components/flow-field-background"

import { LoginForm } from "@/components/login-form"

export default function LoginPage() {
  return (
    <main className="relative isolate flex min-h-svh w-full flex-1 items-center justify-center bg-background px-4 py-10">
      <FlowFieldBackground className="fixed -z-10" />
      <div className="w-full max-w-md">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  )
}
