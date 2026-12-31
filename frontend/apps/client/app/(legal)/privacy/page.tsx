import type { Metadata } from "next"
import Link from "next/link"

import {
  ContactTeam,
  LegalPage,
  type LegalSection,
} from "../_components/legal-page"

export const metadata: Metadata = {
  title: "Privacy Policy · SkillSwap",
  description:
    "What SkillSwap stores about you, who sees it, and for how long.",
}

const sections: LegalSection[] = [
  {
    id: "collect",
    title: "What we store",
    body: (
      <ul>
        <li>
          <strong>Your account:</strong> email, username, display name, and a
          scrambled (hashed) version of your password that we can’t read back.
        </li>
        <li>
          <strong>Your profile, if you fill it in:</strong> first and last name,
          bio, picture and time zone.
        </li>
        <li>
          <strong>What you do here:</strong> lessons, calendar times, bookings,
          reviews, friends, notifications, and reports you send or that are
          about you.
        </li>
        <li>
          <strong>Messages:</strong> your chats with friends, and the chat of a
          session while it is open.
        </li>
        <li>
          <strong>Security data:</strong> your sign-in sessions, your two-factor
          secret if you turn it on, and when you were last seen.
        </li>
        <li>
          <strong>Server logs:</strong> your IP address, browser and the pages
          requested, to keep the site running and stop attacks.
        </li>
      </ul>
    ),
  },
  {
    id: "providers",
    title: "Signing in with Google or GitHub",
    body: (
      <p>
        If you choose this, Google or GitHub sends us your email address and
        basic profile, and we remember which account is linked. If a verified
        email already has a SkillSwap account, the two are linked. We never see
        your Google or GitHub password.
      </p>
    ),
  },
  {
    id: "use",
    title: "What we use it for",
    body: (
      <>
        <p>
          To run SkillSwap: signing you in, showing your lessons, arranging
          sessions, delivering messages, and handling reports.
        </p>
        <p>
          We don’t sell your data, show ads, or use analytics or tracking
          services.
        </p>
      </>
    ),
  },
  {
    id: "visible",
    title: "Who can see what",
    body: (
      <ul>
        <li>
          <strong>Anyone, even without an account:</strong> your published
          lessons, your open times, your display name and picture next to them,
          and reviews about you.
        </li>
        <li>
          <strong>Signed-in members:</strong> your username, bio, time zone and
          the date you joined.
        </li>
        <li>
          <strong>Friends:</strong> whether you are online, and your chat with
          them.
        </li>
        <li>
          <strong>The other person in a session:</strong> the booking, and the
          chat, whiteboard and call you share.
        </li>
        <li>
          <strong>Only you and the site’s staff:</strong> your email and your
          first and last name.
        </li>
        <li>
          <strong>Staff:</strong> reports, with the names of both people. The
          person you report isn’t told.
        </li>
      </ul>
    ),
  },
  {
    id: "sessions",
    title: "Calls, chat and whiteboard",
    body: (
      <ul>
        <li>
          Calls go through our own call server. SkillSwap doesn’t record them,
          but we can’t stop the other person from recording their screen.
        </li>
        <li>
          Your microphone, camera and screen are only used after you join the
          call or turn them on.
        </li>
        <li>
          The session chat is deleted when the session is completed or
          cancelled.
        </li>
        <li>
          The whiteboard is saved in your browser, not on our server. It passes
          through the server to reach the other person.
        </li>
      </ul>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and browser storage",
    body: (
      <>
        <p>
          We only use what the site needs, so there is no cookie banner. Nothing
          here follows you to other sites.
        </p>
        <ul>
          <li>
            <strong>Sign-in cookie:</strong> keeps you signed in for up to 30
            days. Signing out removes it.
          </li>
          <li>
            <strong>Sidebar cookie:</strong> remembers for 7 days whether the
            sidebar is open.
          </li>
          <li>
            <strong>Browser storage:</strong> unfinished lesson drafts, your
            whiteboards, and whether you hid or finished the tutorials. Clearing
            your browser’s site data removes them.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "keeping",
    title: "How long we keep it",
    body: (
      <ul>
        <li>
          Account data, bookings, reviews and messages with friends are kept
          while your account exists. Removing a friend hides your chat from both
          of you, but doesn’t delete it.
        </li>
        <li>
          The database and uploaded pictures are backed up every day. Backups
          aren’t deleted automatically, so deleted data can stay in one until
          the team removes it.
        </li>
      </ul>
    ),
  },
  {
    id: "deleting",
    title: "Changing or deleting your data",
    body: (
      <>
        <p>
          You can change your profile and picture in{" "}
          <Link href="/dashboard/settings">Settings</Link>. To get a copy of
          your data, correct something you can’t edit, or delete your account,{" "}
          <ContactTeam />.
        </p>
        <p>
          Deleting an account is permanent. It removes your profile, lessons,
          calendar, bookings and messages, and the reviews you wrote and
          received.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "How we protect it",
    body: (
      <p>
        Connections are encrypted, passwords are stored hashed, and you can add
        two-factor sign-in. No site is perfectly safe, so use a password you
        don’t use anywhere else.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        When what we store or share changes, we update this page and the date at
        the top.
      </p>
    ),
  },
]

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      summary="We store what SkillSwap needs to work, and nothing to advertise to you or track you. Here is exactly what that means."
      sections={sections}
    />
  )
}
