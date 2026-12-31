"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ArrowsLeftRightIcon,
  CalendarDotsIcon,
  CheckCircleIcon,
  UserMinusIcon,
  UserPlusIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react"
import { Card, CardContent } from "@workspace/ui/components/card"

import { AdminPageLayout } from "@/components/admin-page-layout"
import { LoadError, MetricCard, PageIntro, PanelHeading } from "@/components/admin-ui"
import { ColumnChart } from "@/components/charts"
import { useAdminQuery } from "@/hooks/use-admin-query"
import { getSessionStats, getUserStats, listReports } from "@/lib/admin-api"
import { formatDateTime, formatDay } from "@/lib/format"

const WINDOWS = [7, 30, 90] as const

function OverviewContent() {
  const [days, setDays] = useState<(typeof WINDOWS)[number]>(7)
  const users = useAdminQuery((token, signal) => getUserStats(days, token, signal), String(days))
  const sessions = useAdminQuery((token, signal) => getSessionStats(days, token, signal), String(days))
  const reports = useAdminQuery((token, signal) => listReports(0, 3, token, signal), "latest")

  const error = users.error ?? sessions.error
  const retry = () => {
    users.reload()
    sessions.reload()
  }

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-4 pt-6 md:p-8 md:pt-7">
      <PageIntro
        eyebrow="Overview"
        title="SkillSwap at a glance"
        description="Members and sessions right now, and how the last days went."
        action={
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Last
            <select
              name="days"
              value={days}
              onChange={(event) => setDays(Number(event.target.value) as (typeof WINDOWS)[number])}
              className="h-9 border border-input bg-background px-3 text-xs text-foreground"
            >
              {WINDOWS.map((window) => (
                <option key={window} value={window}>
                  {window} days
                </option>
              ))}
            </select>
          </label>
        }
      />

      {error ? (
        <LoadError message={error} onRetry={retry} />
      ) : !users.data || !sessions.data ? (
        <p role="status" className="text-sm text-muted-foreground">Loading the numbers…</p>
      ) : (
        <>
          <section aria-label="Members" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Members" value={users.data.total} detail="Every account" icon={<UsersThreeIcon />} href="/community/members" />
            <MetricCard label="New members" value={users.data.createdInWindow} detail={`Joined in the last ${days} days`} icon={<UserPlusIcon />} accent="neutral" />
            <MetricCard label="Active" value={users.data.active} detail="Can sign in" icon={<CheckCircleIcon />} accent="neutral" />
            <MetricCard label="Suspended" value={users.data.suspended} detail="Can’t sign in" icon={<UserMinusIcon />} accent="coral" />
          </section>

          <section aria-label="Sessions" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Live now" value={sessions.data.liveNow} detail="Confirmed and happening" icon={<ArrowsLeftRightIcon />} accent="coral" />
            <MetricCard label="Coming up" value={sessions.data.upcoming} detail={`${sessions.data.requested} still waiting for the teacher`} icon={<CalendarDotsIcon />} accent="neutral" />
            <MetricCard label="Completed" value={sessions.data.completed} detail="All time" icon={<CheckCircleIcon />} />
            <MetricCard label="Cancelled" value={sessions.data.cancelled} detail={`Of ${sessions.data.total} bookings in all`} icon={<UserMinusIcon />} accent="neutral" />
          </section>

          <section className="grid gap-4 xl:grid-cols-[1fr_2fr]">
            <Card className="rounded-none shadow-none">
              <PanelHeading title="Registrations" description={`New accounts per day, last ${days} days (UTC).`} />
              <CardContent className="p-4 md:p-5">
                <ColumnChart
                  title="Accounts created"
                  unit="registrations"
                  points={users.data.registrationsPerDay.map((point) => ({ label: formatDay(point.day), value: point.count }))}
                />
              </CardContent>
            </Card>
            <Card className="rounded-none shadow-none">
              <PanelHeading title="Bookings" description={`Per day, last ${days} days (UTC).`} />
              <CardContent className="grid gap-6 p-4 md:grid-cols-3 md:p-5">
                <ColumnChart title="Booked" unit="booked" points={sessions.data.perDay.map((point) => ({ label: formatDay(point.day), value: point.booked }))} />
                <ColumnChart title="Completed" unit="completed" points={sessions.data.perDay.map((point) => ({ label: formatDay(point.day), value: point.completed }))} />
                <ColumnChart title="Cancelled" unit="cancelled" points={sessions.data.perDay.map((point) => ({ label: formatDay(point.day), value: point.cancelled }))} />
              </CardContent>
            </Card>
          </section>
        </>
      )}

      <Card className="rounded-none shadow-none">
        <PanelHeading title="Latest reports" href="/community/reports" linkLabel="All reports" />
        <CardContent className="p-0">
          {reports.error ? (
            <p className="px-5 py-6 text-xs text-muted-foreground">{reports.error}</p>
          ) : !reports.data ? (
            <p role="status" className="px-5 py-6 text-xs text-muted-foreground">Loading…</p>
          ) : reports.data.content.length === 0 ? (
            <p className="px-5 py-6 text-xs text-muted-foreground">No reports yet.</p>
          ) : (
            <ul>
              {reports.data.content.map((report) => (
                <li key={report.id} className="border-b px-4 py-3 last:border-b-0 md:px-5">
                  <p className="text-xs">
                    <Link href={`/community/members/${encodeURIComponent(report.reportedId)}`} className="font-semibold hover:underline">
                      {report.reportedName}
                    </Link>{" "}
                    <span className="text-muted-foreground">
                      reported by {report.reporterName}, {formatDateTime(report.createdAt)}
                    </span>
                  </p>
                  <p className="mt-1 line-clamp-2 max-w-[75ch] text-xs text-muted-foreground">{report.text}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </main>
  )
}

export default function OverviewPage() {
  return (
    <AdminPageLayout>
      <OverviewContent />
    </AdminPageLayout>
  )
}
