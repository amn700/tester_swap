import type { Metadata } from "next"

import { LessonEditor } from "../_components/lesson-editor"

export const metadata: Metadata = {
  title: "Create a lesson",
}

export default function NewLessonPage() {
  return <LessonEditor />
}
