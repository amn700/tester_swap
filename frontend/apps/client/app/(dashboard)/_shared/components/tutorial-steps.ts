export type TutorialId = "create-lesson" | "find-lesson"

export interface TutorialStep {
  target: string
  title: string
  body: string
  isOnPage: (pathname: string) => boolean
  hasNext?: boolean
  href?: string
  missing?: string
  side?: "right"
  needs?: { target: string; otherwise: string }
}

export interface Tutorial {
  title: string
  description: string
  home: string
  steps: TutorialStep[]
  finished: { title: string; body: string }
  finishedWithout?: { title: string; body: string }
}

const isMyLessons = (pathname: string) => pathname === "/dashboard/lessons"
const isLessonEditor = (pathname: string) =>
  /^\/dashboard\/lessons\/(new|[^/]+\/edit)$/.test(pathname)
const isLessonDetail = (pathname: string) =>
  /^\/dashboard\/lessons\/[^/]+$/.test(pathname) && !isLessonEditor(pathname)
const isDiscover = (pathname: string) => pathname === "/dashboard/discover"

export const TUTORIALS: Record<TutorialId, Tutorial> = {
  "create-lesson": {
    title: "Create your first lesson",
    description: "Describe a skill, open some time, and publish it.",
    home: "/dashboard/lessons",
    steps: [
      {
        target: "nav:/dashboard/lessons",
        title: "Open My lessons",
        body: "Everything you teach lives here.",
        isOnPage: (pathname) =>
          !isMyLessons(pathname) && !isLessonEditor(pathname),
        href: "/dashboard/lessons",
        side: "right",
      },
      {
        target: "create-lesson",
        title: "Start a lesson",
        body: "Select this to open the lesson form.",
        isOnPage: isMyLessons,
      },
      {
        target: "lesson-title",
        title: "Name your lesson",
        body: "Say what you teach in a few words. Learners search for this.",
        isOnPage: isLessonEditor,
        hasNext: true,
      },
      {
        target: "lesson-category",
        title: "Pick a category",
        body: "Choose the closest match, so learners can filter for it.",
        isOnPage: isLessonEditor,
        hasNext: true,
      },
      {
        target: "lesson-description",
        title: "Describe it",
        body: "Write at least 20 characters on what a learner will get out of it.",
        isOnPage: isLessonEditor,
        hasNext: true,
      },
      {
        target: "lesson-continue-1",
        title: "Continue",
        body: "All filled in? Select Continue. Anything missing is pointed out.",
        isOnPage: isLessonEditor,
      },
      {
        target: "lesson-room",
        title: "Choose how you meet",
        body: "Keep video on to talk face to face, or turn it off for chat and canvas only.",
        isOnPage: isLessonEditor,
        hasNext: true,
      },
      {
        target: "lesson-availability",
        title: "Open some time",
        body: "Select Edit availability and add a time you are free. Learners can only book open times.",
        isOnPage: isLessonEditor,
        hasNext: true,
      },
      {
        target: "lesson-continue-2",
        title: "Continue to the review",
        body: "Select Continue to check everything once more.",
        isOnPage: isLessonEditor,
      },
      {
        target: "lesson-publish",
        title: "Publish it",
        body: "Happy with it? Publish, and learners can find your lesson in Discover.",
        isOnPage: isLessonEditor,
      },
    ],
    finished: {
      title: "Your first lesson is live",
      body: "You’ll get a notification when someone asks for a session. Confirm it from Home.",
    },
  },
  "find-lesson": {
    title: "Find your first lesson",
    description: "Search Discover, open a lesson, and request a time.",
    home: "/dashboard/discover",
    steps: [
      {
        target: "nav:/dashboard/discover",
        title: "Open Discover",
        body: "Every published lesson is listed here.",
        isOnPage: (pathname) =>
          !isDiscover(pathname) && !isLessonDetail(pathname),
        href: "/dashboard/discover",
        side: "right",
      },
      {
        target: "discover-search",
        title: "Search for a skill",
        body: "Type what you want to learn, or a teacher’s name. Leave it empty to see everything.",
        isOnPage: isDiscover,
        hasNext: true,
      },
      {
        target: "discover-filters",
        title: "Narrow it down",
        body: "Tick Has free times to only see lessons you can book now.",
        isOnPage: isDiscover,
        hasNext: true,
      },
      {
        target: "discover-lesson",
        title: "Open a lesson",
        body: "Select View lesson on this one, or on any other you like.",
        isOnPage: isDiscover,
        missing:
          "No lesson matches right now. Change the search or the filters, or come back later.",
      },
      {
        target: "lesson-booking",
        title: "Request a time",
        body: "Pick a free time and send the request. The teacher then confirms it.",
        isOnPage: isLessonDetail,
        needs: {
          target: "booking-times",
          otherwise:
            "This is where you pick a free time, but there are none here right now. Finish, or try another lesson in Discover.",
        },
      },
    ],
    finished: {
      title: "Request sent",
      body: "You’ll get a notification when the teacher confirms. The session then shows on Home.",
    },
    finishedWithout: {
      title: "You know the way",
      body: "To book, tick Has free times in Discover, open a lesson and request a time.",
    },
  },
}
