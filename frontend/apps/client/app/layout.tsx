import type { Metadata } from "next"

import "./client-theme.css"
import "./client-rounded.css"
import { AuthProvider } from "@/components/auth-provider"

export const metadata: Metadata = {
  title: "SkillSwap — Trade skills, learn together",
  description:
    "Trade what you know. Learn what you love. Find a person, share a skill, and grow together.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className="client-rounded dark font-sans antialiased"
    >
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
