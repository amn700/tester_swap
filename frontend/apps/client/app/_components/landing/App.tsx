import { HowItWorks } from "./HowItWorks"
import { LandingHero } from "./LandingHero"
import { SiteFooter } from "./SiteFooter"

type LandingProps = {
  accent?: string
  ground?: string
}

export default function App({
  accent = "#45D6B5",
  ground = "#171821",
}: LandingProps) {
  return (
    <div className="min-h-screen bg-background font-sans font-normal text-foreground">
      <main>
        <LandingHero accent={accent} ground={ground} />
        <HowItWorks />
      </main>
      <SiteFooter />
    </div>
  )
}
