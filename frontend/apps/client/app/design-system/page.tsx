import type { Metadata } from "next"
import Link from "next/link"
import {
  BellIcon,
  CalendarBlankIcon,
  ChalkboardIcon,
  CompassIcon,
  FlagIcon,
  GearIcon,
  PhoneIcon,
  StarIcon,
  UsersIcon,
} from "@phosphor-icons/react/ssr"
import { FlowFieldBackground } from "@workspace/ui/components/flow-field-background"
import { SessionBadge } from "@workspace/ui/components/session-badge"
import {
  Logo,
  LogoMark,
  LogoWordmark,
} from "@workspace/ui/components/skillswap-logo"
import { Spinner } from "@workspace/ui/components/spinner"
import { StarRating } from "@workspace/ui/components/star-rating"
import { StatusBadge } from "@workspace/ui/components/status-badge"
import { UserAvatar } from "@workspace/ui/components/user-avatar"

import { SiteFooter } from "../_components/landing/SiteFooter"

export const metadata: Metadata = {
  title: "Design system · SkillSwap",
  description:
    "The components, colors, type and icons SkillSwap is built from.",
  robots: { index: false },
}

const COLORS = [
  { name: "primary", swatch: "bg-primary", use: "Main buttons, focus, brand" },
  { name: "open", swatch: "bg-open", use: "Free time, active lessons" },
  { name: "teaching", swatch: "bg-teaching", use: "Sessions you teach" },
  { name: "learning", swatch: "bg-learning", use: "Sessions you learn in" },
  {
    name: "destructive",
    swatch: "bg-destructive",
    use: "Removing, errors, paused lessons",
  },
  { name: "background", swatch: "bg-background", use: "The page" },
  { name: "card", swatch: "bg-card", use: "Cards and dialogs" },
  { name: "muted", swatch: "bg-muted", use: "Quiet areas" },
  { name: "foreground", swatch: "bg-foreground", use: "Text" },
  {
    name: "muted-foreground",
    swatch: "bg-muted-foreground",
    use: "Secondary text",
  },
]

const TYPE = [
  { name: "4xl, bold", className: "text-4xl font-bold tracking-tight" },
  { name: "2xl, bold", className: "text-2xl font-bold tracking-tight" },
  { name: "xl, semibold", className: "text-xl font-semibold" },
  { name: "base, regular", className: "text-base" },
  { name: "sm, regular", className: "text-sm" },
]

const ICONS = [
  { name: "Discover", Icon: CompassIcon },
  { name: "Calendar", Icon: CalendarBlankIcon },
  { name: "Friends", Icon: UsersIcon },
  { name: "Whiteboard", Icon: ChalkboardIcon },
  { name: "Call", Icon: PhoneIcon },
  { name: "Notifications", Icon: BellIcon },
  { name: "Rating", Icon: StarIcon },
  { name: "Report", Icon: FlagIcon },
  { name: "Settings", Icon: GearIcon },
]

const COMPONENTS: { name: string; use: string; example: React.ReactNode }[] = [
  {
    name: "Logo",
    use: "Symbol and name together: headers, sign-in, footer.",
    example: <Logo className="text-3xl" />,
  },
  {
    name: "LogoMark",
    use: "The symbol alone, for small places such as a closed sidebar.",
    example: <LogoMark title="SkillSwap symbol" className="text-4xl" />,
  },
  {
    name: "LogoWordmark",
    use: "The name alone, next to a symbol that is already there.",
    example: <LogoWordmark title="SkillSwap name" className="text-3xl" />,
  },
  {
    name: "FlowFieldBackground",
    use: "Moving arrows behind sign-in and status pages.",
    example: (
      <div className="relative h-24 w-full overflow-hidden rounded-md">
        <FlowFieldBackground />
      </div>
    ),
  },
  {
    name: "UserAvatar",
    use: "A member’s picture, or one drawn from their id, with an online dot.",
    example: (
      <div className="flex items-center gap-4">
        <UserAvatar userId="ada" size="lg" status="online" />
        <UserAvatar userId="grace" size="lg" status="away" />
        <UserAvatar userId="linus" size="lg" status="offline" />
      </div>
    ),
  },
  {
    name: "SessionBadge",
    use: "Which side of a session you are on.",
    example: (
      <div className="flex gap-2">
        <SessionBadge kind="teaching" />
        <SessionBadge kind="learning" />
      </div>
    ),
  },
  {
    name: "StatusBadge",
    use: "Where a booking stands.",
    example: (
      <div className="flex flex-wrap justify-center gap-2">
        <StatusBadge tone="waiting">Requested</StatusBadge>
        <StatusBadge tone="active">Confirmed</StatusBadge>
        <StatusBadge tone="done">Completed</StatusBadge>
        <StatusBadge tone="off">Cancelled</StatusBadge>
      </div>
    ),
  },
  {
    name: "StarRating",
    use: "An average rating or the stars of one review.",
    example: <StarRating value={3.8} />,
  },
  {
    name: "Spinner",
    use: "Something is loading. Always with text that says what.",
    example: (
      <p className="flex items-center gap-3 text-sm">
        <Spinner /> Loading your sessions…
      </p>
    ),
  },
  {
    name: "StatusScreen",
    use: "A whole page for not found, errors and loading.",
    example: (
      <p className="text-center text-sm text-muted-foreground">
        Fills the window. Open any address that doesn’t exist to see it.
      </p>
    ),
  },
  {
    name: "StatusPanel",
    use: "The same message inside the dashboard, with the sidebar kept.",
    example: (
      <p className="text-center text-sm text-muted-foreground">
        Shows when a dashboard page fails to load.
      </p>
    ),
  },
]

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex max-w-[65ch] flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

export default function DesignSystemPage() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border px-6 py-5">
        <div className="mx-auto w-full max-w-[1120px]">
          <Link
            href="/"
            aria-label="SkillSwap home"
            className="inline-block rounded-sm"
          >
            <Logo className="text-[22px]" />
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-16 px-6 py-14 max-[700px]:py-10">
        <div className="flex max-w-[65ch] flex-col gap-4">
          <h1 className="text-4xl font-bold tracking-tight">Design system</h1>
          <p className="text-lg leading-8 text-muted-foreground">
            The parts SkillSwap’s pages are built from. Everything here is the
            real component, so it changes when the app does.
          </p>
        </div>

        <Section
          title="Components"
          description={`${COMPONENTS.length} shared components we wrote ourselves, in packages/ui. Buttons, dialogs and form fields come from shadcn/ui, in our colors and type.`}
        >
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {COMPONENTS.map(({ name, use, example }) => (
              <li
                key={name}
                className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card"
              >
                <div className="flex min-h-32 flex-1 items-center justify-center p-5">
                  {example}
                </div>
                <div className="border-t border-border p-5">
                  <h3 className="font-semibold">{name}</h3>
                  <p className="text-sm text-muted-foreground">{use}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Colors" description="Each color has one meaning.">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {COLORS.map(({ name, swatch, use }) => (
              <li key={name} className="flex flex-col gap-2">
                <span
                  aria-hidden
                  className={`h-16 rounded-lg border border-border ${swatch}`}
                />
                <span className="text-sm font-semibold">{name}</span>
                <span className="text-sm text-muted-foreground">{use}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          title="Type"
          description="One family, Manrope, served from our own site. Size and weight set the order."
        >
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {TYPE.map(({ name, className }) => (
              <li
                key={name}
                className="grid items-baseline gap-2 py-4 sm:grid-cols-[10rem_minmax(0,1fr)]"
              >
                <span className="text-sm text-muted-foreground">{name}</span>
                <span className={className}>Teach what you know</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          title="Icons"
          description="Phosphor icons. An icon keeps one meaning across the app and sits next to a label wherever there is room."
        >
          <ul className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-5 lg:grid-cols-9">
            {ICONS.map(({ name, Icon }) => (
              <li
                key={name}
                className="flex flex-col items-center gap-2 text-center text-sm"
              >
                <Icon aria-hidden className="size-7" />
                {name}
              </li>
            ))}
          </ul>
        </Section>
      </main>
      <SiteFooter />
    </div>
  )
}
