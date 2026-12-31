import Link from "next/link"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export default function LessonNotFound() {
  return (
    <Card role="status">
      <CardHeader>
        <CardTitle>Lesson not found</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p>This lesson may not exist, or it may not be published yet.</p>
        <Link
          href="/dashboard/discover"
          className="w-fit text-sm font-medium text-primary underline"
        >
          Back to Discover
        </Link>
      </CardContent>
    </Card>
  )
}
