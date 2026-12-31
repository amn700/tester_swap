import type { Metadata } from "next"
import Link from "next/link"

import {
  ContactTeam,
  LegalPage,
  type LegalSection,
} from "../_components/legal-page"

export const metadata: Metadata = {
  title: "Terms of Service · SkillSwap",
  description: "What you agree to when you teach or learn on SkillSwap.",
}

const sections: LegalSection[] = [
  {
    id: "about",
    title: "What SkillSwap is",
    body: (
      <>
        <p>
          SkillSwap is a place where members teach each other. You can publish
          lessons, open free times in your calendar, book other members’
          lessons, and meet in an online session room.
        </p>
        <p>
          It is a student project made as part of the 42 curriculum. It is free,
          and no money changes hands: don’t charge for a lesson or ask another
          member for payment.
        </p>
        <p>
          By creating an account or using the site, you agree to these terms and
          to the <Link href="/community">Community rules</Link>.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <ul>
        <li>Use an email address that belongs to you.</li>
        <li>Don’t pretend to be somebody else.</li>
        <li>
          Keep your password to yourself. You are responsible for what is done
          with your account. You can turn on two-factor sign-in in Settings.
        </li>
        <li>
          If you are too young to agree to terms like these where you live, ask
          a parent or guardian first.
        </li>
      </ul>
    ),
  },
  {
    id: "teaching",
    title: "When you teach",
    body: (
      <ul>
        <li>Describe your lesson truthfully, and teach what you described.</li>
        <li>
          Only open times when you are really free. A request waits for your
          answer, and expires if you haven’t confirmed it by the start time.
        </li>
        <li>
          Pausing a lesson hides it from Discover. Sessions already booked still
          take place.
        </li>
        <li>
          Mark the session as done when it is over, so you can both review.
        </li>
      </ul>
    ),
  },
  {
    id: "learning",
    title: "When you learn",
    body: (
      <ul>
        <li>
          A booking is a request until the teacher confirms it. Only book times
          you mean to attend.
        </li>
        <li>
          If you can’t make it, cancel before the session starts, so the teacher
          gets the time back.
        </li>
        <li>
          Lessons come from other members. SkillSwap doesn’t check their
          qualifications, so use your own judgement, above all for anything to
          do with health, money or safety.
        </li>
      </ul>
    ),
  },
  {
    id: "content",
    title: "What you post",
    body: (
      <>
        <p>
          Your lessons, messages, drawings, pictures and reviews stay yours. You
          let SkillSwap store them and show them to other members, only as far
          as the site needs to work.
        </p>
        <p>
          Only post what you have the right to share. Reviews can’t be edited or
          deleted once sent, so write them with care.
        </p>
      </>
    ),
  },
  {
    id: "enforcement",
    title: "Breaking the rules",
    body: (
      <>
        <p>
          Members can report each other, and the team reads the reports. If
          someone breaks these terms or the Community rules, we can suspend the
          account, which blocks sign-in, or delete it.
        </p>
        <p>
          If you think we got it wrong, <ContactTeam />.
        </p>
      </>
    ),
  },
  {
    id: "ending",
    title: "Leaving SkillSwap",
    body: (
      <p>
        You can stop using SkillSwap whenever you like. There is no button to
        delete your account yet: <ContactTeam /> and an administrator will do
        it. The <Link href="/privacy#deleting">Privacy Policy</Link> explains
        what is deleted.
      </p>
    ),
  },
  {
    id: "liability",
    title: "What we can’t promise",
    body: (
      <p>
        SkillSwap is provided as it is. It can be down, lose data or change
        without notice, so keep your own copy of anything important. As far as
        the law allows, the team isn’t responsible for what members teach, say
        or do, or for losses that come from using the site. Nothing here takes
        away rights the law gives you.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        When these terms change, the date at the top changes too. If you keep
        using SkillSwap after that, you accept the new version.
      </p>
    ),
  },
]

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      summary="Teach honestly, turn up when you said you would, and treat people well. The details are below."
      sections={sections}
    />
  )
}
