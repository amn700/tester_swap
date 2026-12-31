import { Geist, JetBrains_Mono } from "next/font/google"

import "./admin-theme.css"
import { ThemeProvider } from "@/components/theme-provider"
import { AdminSidebarState } from "@/components/admin-sidebar-state"
import { Toaster } from "@workspace/ui/components/sonner"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import { AuthProvider } from "@/components/auth-provider"
import { cn } from "@workspace/ui/lib/utils"

// Not preloaded: Firefox warns whenever a preloaded font isn't drawn within a few
// seconds. They load as soon as text needs them, like the client app's font.
const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  preload: false,
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  preload: false,
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontSans.variable,
        "font-sans",
        jetbrainsMono.variable
      )}
    >
      <body>
        <ThemeProvider>
          <AuthProvider>
            <TooltipProvider>
              <AdminSidebarState>{children}</AdminSidebarState>
            </TooltipProvider>
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
