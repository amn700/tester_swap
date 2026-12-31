import type { CSSProperties } from "react"
import { LogoMark } from "@workspace/ui/components/skillswap-logo"
import { ButtonLink } from "./ButtonLink"
import { SiteHeader } from "./SiteHeader"
import { FlowFieldBackground } from "@workspace/ui/components/flow-field-background"

type LandingHeroProps = {
  accent: string
  ground: string
}

function HeroArtwork() {
  return (
    <>
      <FlowFieldBackground veil={false} />
      <img
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-full w-full object-cover"
        // Without this, every page that prefetches "/" preloads the image too.
        fetchPriority="low"
        src="/skill-objects.svg"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-full w-full"
        style={{
          background: "rgba(23,24,33,.5)",
          WebkitMaskImage:
            "radial-gradient(ellipse 42% 48% at 50% 40%,transparent 30%,#000 100%)",
          maskImage:
            "radial-gradient(ellipse 42% 48% at 50% 40%,transparent 30%,#000 100%)",
        }}
      />
    </>
  )
}

function BrandLogo({ accent }: Pick<LandingHeroProps, "accent">) {
  return (
    <div
      className="logo group relative block cursor-default"
      style={
        {
          "--ink": "#F4F4FA",
          "--acc": accent,
        } as CSSProperties
      }
      tabIndex={0}
    >
      <LogoMark className="absolute top-1/2 right-full mr-[.3em] h-[1.26em] -translate-y-1/2 text-[clamp(56px,8vw,104px)] [&_[data-part=accent]]:fill-(--acc) group-hover:[&_[data-part=accent]]:fill-(--ink) group-focus:[&_[data-part=accent]]:fill-(--ink) [&_[data-part=ink]]:fill-(--ink) group-hover:[&_[data-part=ink]]:fill-(--acc) group-focus:[&_[data-part=ink]]:fill-(--acc) [&_path]:transition-[fill] [&_path]:duration-500" />
      <h1
        aria-label="SkillSwap"
        className="m-0 cursor-default text-left font-sans text-[clamp(56px,8vw,104px)] leading-none font-bold tracking-[-.07em]"
      >
        <span className="w1 block text-[#F4F4FA] transition-transform duration-[.7s] [transition-timing-function:cubic-bezier(.45,0,.2,1)] group-hover:translate-y-full group-focus:translate-y-full">
          Skill
        </span>
        <span
          className="w2 block transition-transform duration-[.7s] [transition-timing-function:cubic-bezier(.45,0,.2,1)] group-hover:-translate-y-full group-focus:-translate-y-full"
          style={{ color: accent }}
        >
          Swap
        </span>
      </h1>
    </div>
  )
}

function HeroCopy() {
  return (
    <div className="absolute top-[56%] left-1/2 z-[3] w-[min(620px,calc(100%_-_40px))] -translate-x-1/2 text-center max-[700px]:top-[55%] max-[700px]:w-[calc(100%_-_32px)] max-[390px]:top-[54%]">
      <p className="mx-auto mb-[18px] text-base leading-[1.7] text-[#F4F4FA] [text-shadow:0_2px_18px_#171821] max-[700px]:text-sm">
        Trade what you know.{" "}
        <strong className="font-normal text-[#45D6B5]">
          Learn what you love.
        </strong>
        <br />
        Find a person, share a skill, and grow together.
      </p>
      <div className="flex flex-wrap justify-center gap-[10px]">
        <ButtonLink href="/signup">Find your first swap &rarr;</ButtonLink>
        <ButtonLink href="#how-it-works" variant="outline">
          How it works
        </ButtonLink>
      </div>
    </div>
  )
}

export function LandingHero({ accent, ground }: LandingHeroProps) {
  return (
    <section
      aria-label="SkillSwap"
      className="hero relative isolate box-border flex min-h-[max(100vh,960px)] w-full items-center justify-center overflow-hidden px-6 pt-12 pb-[220px] max-[700px]:min-h-[max(100svh,760px)]"
      id="top"
      style={{ backgroundColor: ground }}
    >
      <SiteHeader />
      <HeroArtwork />
      <BrandLogo accent={accent} />
      <HeroCopy />
    </section>
  )
}
