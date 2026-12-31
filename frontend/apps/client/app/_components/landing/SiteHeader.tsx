import { ButtonLink } from "./ButtonLink"
import { SiteNavLink } from "./SiteNavLink"

export function SiteHeader() {
  return (
    <header className="absolute top-6 left-1/2 z-[4] -translate-x-1/2 max-[390px]:top-4">
      <nav
        aria-label="Main navigation"
        className="flex items-center rounded-full border border-white/15 bg-[#171821]/75 p-2 text-sm shadow-[0_12px_36px_rgba(0,0,0,.24)] backdrop-blur-xl max-[390px]:p-1"
      >
        <SiteNavLink href="#how-it-works" location="header">
          How it works
        </SiteNavLink>
        <span
          aria-hidden="true"
          className="h-px w-10 shrink-0 max-[700px]:w-3"
        />
        <div className="flex shrink-0 items-center gap-2 max-[390px]:gap-1">
          <ButtonLink
            className="max-[700px]:min-h-10 max-[700px]:px-3 max-[700px]:text-[13px] max-[390px]:px-2.5"
            href="/signin"
            shape="pill"
            variant="outline"
          >
            Log in
          </ButtonLink>
          <ButtonLink
            className="max-[700px]:min-h-10 max-[700px]:px-3 max-[700px]:text-[13px] max-[390px]:px-2.5"
            href="/signup"
            shape="pill"
          >
            Get started
          </ButtonLink>
        </div>
      </nav>
    </header>
  )
}
