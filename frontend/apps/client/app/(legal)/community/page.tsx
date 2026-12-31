import type { Metadata } from "next"
import Link from "next/link"

import {
  ContactTeam,
  LegalPage,
  type LegalSection,
} from "../_components/legal-page"

export const metadata: Metadata = {
  title: "Community rules · SkillSwap",
  description: "How members treat each other on SkillSwap, and how to report.",
}

const sections: LegalSection[] = [
  {
    id: "respect",
    title: "Respect each other",
    body: (
      <ul>
        <li>
          No harassment, threats, insults or hate, in lessons, messages, calls
          or reviews.
        </li>
        <li>No sexual content or advances.</li>
        <li>
          Be patient. People here are learning, and many are teaching for the
          first time.
        </li>
      </ul>
    ),
  },
  {
    id: "profile",
    title: "Your name and picture",
    body: (
      <p>
        Everyone sees them, so keep them suitable for everyone: nothing sexual,
        violent or hateful, and no picture of another person passed off as you.
      </p>
    ),
  },
  {
    id: "lessons",
    title: "Lessons",
    body: (
      <ul>
        <li>Teach something real, and say what it is in the description.</li>
        <li>
          Nothing illegal or dangerous, and no lessons that only advertise
          something.
        </li>
        <li>Don’t ask for money, gifts or passwords.</li>
      </ul>
    ),
  },
  {
    id: "sessions",
    title: "In the session room",
    body: (
      <ul>
        <li>Be on time, and cancel before the start if you can’t come.</li>
        <li>Don’t record or take pictures of someone without asking first.</li>
        <li>
          Before sharing your screen, close anything private. You can leave a
          session whenever you feel uncomfortable.
        </li>
      </ul>
    ),
  },
  {
    id: "reviews",
    title: "Honest reviews",
    body: (
      <p>
        Review the session you had, not the person. Don’t trade good reviews or
        use a bad one as a threat.
      </p>
    ),
  },
  {
    id: "reporting",
    title: "Reporting a problem",
    body: (
      <>
        <p>
          Select <strong>Report</strong> in the session room, on the session’s
          page or in your history, and say what happened: a problem in a
          session, a picture or messages. Only the team reads it, and the other
          person isn’t told.
        </p>
        <p>
          A report belongs to a session, so you can only report members you have
          booked with, once per session. The button goes away once you have.
        </p>
        <p>
          For anything else, <ContactTeam />. If someone is in danger, call your
          local emergency number first.
        </p>
      </>
    ),
  },
  {
    id: "consequences",
    title: "What happens next",
    body: (
      <p>
        The team reads the report and decides. An account that breaks these
        rules can be suspended or deleted, as the{" "}
        <Link href="/terms#enforcement">Terms of Service</Link> explain.
      </p>
    ),
  },
]

export default function CommunityPage() {
  return (
    <LegalPage
      title="Community rules"
      summary="SkillSwap works because strangers are kind enough to teach each other. These rules keep it that way."
      sections={sections}
    />
  )
}
