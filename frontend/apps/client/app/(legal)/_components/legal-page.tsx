import { connection } from "next/server"

import { LEGAL_UPDATED } from "@/lib/legal-links"

export type LegalSection = {
  id: string
  title: string
  body: React.ReactNode
}

export function LegalPage({
  title,
  summary,
  sections,
}: {
  title: string
  summary: string
  sections: LegalSection[]
}) {
  return (
    <div className="mx-auto grid w-full max-w-[1120px] gap-x-16 gap-y-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <header className="flex max-w-[65ch] flex-col gap-4 lg:col-start-2">
        <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
        <p className="text-lg leading-8 text-muted-foreground">{summary}</p>
        <p className="text-sm text-muted-foreground">
          Last updated {LEGAL_UPDATED}
        </p>
      </header>

      <nav
        aria-label="On this page"
        className="self-start lg:sticky lg:top-8 lg:col-start-1 lg:row-span-2 lg:row-start-1"
      >
        <p className="mb-3 text-sm font-semibold">On this page</p>
        <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
          {sections.map(({ id, title: name }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="underline-offset-4 hover:text-foreground hover:underline"
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex max-w-[65ch] flex-col gap-12 lg:col-start-2">
        {sections.map(({ id, title: name, body }) => (
          <section
            key={id}
            id={id}
            aria-labelledby={`${id}-title`}
            className="flex scroll-mt-8 flex-col gap-4 leading-7 text-foreground/90 [&_a]:font-medium [&_a]:text-swap-mint [&_a]:underline [&_a]:underline-offset-4 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5 [&_ul]:marker:text-primary"
          >
            <h2
              id={`${id}-title`}
              className="text-xl font-semibold tracking-tight text-foreground"
            >
              {name}
            </h2>
            {body}
          </section>
        ))}
      </div>
    </div>
  )
}

export async function ContactTeam() {
  await connection()
  const email = process.env.CONTACT_EMAIL?.trim()

  return email ? (
    <>
      write to <a href={`mailto:${email}`}>{email}</a>
    </>
  ) : (
    <>contact the SkillSwap team</>
  )
}
