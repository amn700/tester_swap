"use client"

import Link from "next/link"
import { useState } from "react"
import { ShieldCheckIcon } from "@phosphor-icons/react"
import { Card, CardContent } from "@workspace/ui/components/card"

import { Initials, LoadError, PageIntro, Pager } from "@/components/admin-ui"
import { useAdminQuery } from "@/hooks/use-admin-query"
import { listReports, type Report } from "@/lib/admin-api"
import { formatDateTime } from "@/lib/format"

const PAGE_SIZE = 20

export function ReportsQueue() {
  const [page, setPage] = useState(0)
  const { data, error, isLoading, reload } = useAdminQuery(
    (token, signal) => listReports(page, PAGE_SIZE, token, signal),
    String(page)
  )

  return (
    <main className="flex flex-1 flex-col gap-5 bg-background p-4 pt-6 md:p-8 md:pt-7">
      <PageIntro
        eyebrow="Trust & safety"
        title="Reports"
        description="What members wrote when they reported someone after a session, newest first. Open the reported member to suspend them."
      />

      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading reports…
        </p>
      ) : data.content.length === 0 ? (
        <Card className="rounded-none shadow-none">
          <CardContent className="flex min-h-64 flex-col items-center justify-center gap-2 p-6 text-center">
            <ShieldCheckIcon className="size-8 text-muted-foreground" />
            <p className="text-sm font-medium">No reports</p>
            <p className="max-w-sm text-xs leading-5 text-muted-foreground">
              Members report someone from the session room. Their reports show
              up here as soon as they’re sent.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div
          className={`flex flex-col gap-3 transition-opacity ${isLoading ? "opacity-60" : ""}`}
          aria-busy={isLoading}
        >
          <ol className="flex flex-col gap-3">
            {data.content.map((report) => (
              <li key={report.id}>
                <ReportCard report={report} />
              </li>
            ))}
          </ol>
          <Pager
            page={data.page.number}
            totalPages={data.page.totalPages}
            totalElements={data.page.totalElements}
            noun={["report", "reports"]}
            onPage={setPage}
          />
        </div>
      )}
    </main>
  )
}

function ReportCard({ report }: { report: Report }) {
  return (
    <article className="border bg-card" aria-label={`Report about ${report.reportedName}`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-5">
        <Link
          href={`/community/members/${encodeURIComponent(report.reportedId)}`}
          className="group flex min-w-0 items-center gap-3"
        >
          <Initials name={report.reportedName} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold group-hover:text-[#16776e] group-hover:underline">
              {report.reportedName}
            </span>
            <span className="block text-xs text-muted-foreground">Reported member</span>
          </span>
        </Link>
        <time dateTime={report.createdAt} className="text-xs text-muted-foreground">
          Sent {formatDateTime(report.createdAt)}
        </time>
      </header>
      <div className="flex flex-col gap-3 px-4 py-4 md:px-5">
        <p className="max-w-[75ch] text-sm leading-6 whitespace-pre-wrap break-words">
          {report.text}
        </p>
        <p className="text-xs text-muted-foreground">
          By{" "}
          <Link
            href={`/community/members/${encodeURIComponent(report.reporterId)}`}
            className="font-medium text-foreground hover:underline"
          >
            {report.reporterName}
          </Link>
          , about the session {report.lessonTitle} on{" "}
          <time dateTime={report.sessionStartsAt}>
            {formatDateTime(report.sessionStartsAt)}
          </time>
          .
        </p>
      </div>
    </article>
  )
}
