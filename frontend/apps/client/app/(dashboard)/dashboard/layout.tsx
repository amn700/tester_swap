import { SidebarInset } from "@workspace/ui/components/sidebar"
import { AppSidebar } from "../_shared/components/app-sidebar"
import { AppSidebarProvider } from "../_shared/components/app-sidebar-provider"
import { DashboardHeader } from "../_shared/components/dashboard-header"
import { TutorialProvider } from "../_shared/components/tutorial-provider"

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <AppSidebarProvider>
      <TutorialProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <DashboardHeader />
          <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 p-4 pt-0">
            {children}
          </main>
        </SidebarInset>
      </TutorialProvider>
    </AppSidebarProvider>
  )
}
