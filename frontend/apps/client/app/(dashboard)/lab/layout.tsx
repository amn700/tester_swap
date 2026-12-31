import { Suspense } from "react"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { SidebarInset } from "@workspace/ui/components/sidebar"
import { AppSidebar } from "../_shared/components/app-sidebar"
import { AppSidebarProvider } from "../_shared/components/app-sidebar-provider"
import { LoadingScreen } from "../../_components/status/status-screen"
import LabWorkspace from "./_components/lab-workspace"

export default function LabLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <div className="hidden h-svh md:block">
        <AppSidebarProvider className="h-svh overflow-hidden">
          <AppSidebar />
          <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
            <Suspense
              fallback={
                <LoadingScreen
                  title="Opening the session room…"
                  description="Getting the whiteboard, call and chat ready."
                />
              }
            >
              <LabWorkspace>{children}</LabWorkspace>
            </Suspense>
          </SidebarInset>
        </AppSidebarProvider>
      </div>
      <main
        aria-labelledby="lab-device-requirement"
        className="grid h-svh place-items-center bg-background px-6 text-center md:hidden"
      >
        <div className="max-w-md space-y-3">
          <h1
            id="lab-device-requirement"
            className="text-xl font-semibold text-foreground"
          >
            The lab requires a tablet or computer
          </h1>
          <p className="text-sm text-muted-foreground">
            Lab sessions need a screen at least 768 pixels wide. Please open the
            lab on a tablet or desktop.
          </p>
          <Button nativeButton={false} render={<Link href="/dashboard" />}>
            Back to your dashboard
          </Button>
        </div>
      </main>
    </>
  )
}
