import type { Metadata } from "next"

import { LessonEditor } from "../../_components/lesson-editor"

export const metadata: Metadata = {
  title: "Edit lesson",
}

export default function EditLessonPage() {
  return <LessonEditor />
}
