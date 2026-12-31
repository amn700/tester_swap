import { Logo } from "@workspace/ui/components/skillswap-logo"

import { LEGAL_LINKS } from "@/lib/legal-links"

import { SiteNavLink } from "./SiteNavLink"

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background px-6 py-8 max-[700px]:py-7">
      <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-5 max-[700px]:flex-col max-[700px]:items-start">
        <div className="flex items-center gap-5 max-[700px]:flex-col max-[700px]:items-start max-[700px]:gap-3">
          <a
            aria-label="SkillSwap, back to top"
            className="rounded-sm text-foreground"
            href="#top"
          >
            <Logo className="text-[22px]" tone="on-dark" />
          </a>
          <p className="m-0 text-sm text-muted-foreground">
            © 2026 SkillSwap. Made for curious people.
          </p>
        </div>
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-muted-foreground"
        >
          <SiteNavLink href="/#how-it-works" location="footer">
            How it works
          </SiteNavLink>
          <SiteNavLink href="/signin" location="footer">
            Sign in
          </SiteNavLink>
          <SiteNavLink href="/signup" location="footer">
            Join SkillSwap
          </SiteNavLink>
          {LEGAL_LINKS.map(({ href, label }) => (
            <SiteNavLink key={href} href={href} location="footer">
              {label}
            </SiteNavLink>
          ))}
        </nav>
      </div>
    </footer>
  )
}
