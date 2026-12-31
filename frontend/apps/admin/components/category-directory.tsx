"use client"

import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { LoadError, PageIntro, PanelHeading } from "@/components/admin-ui"
import { BarList } from "@/components/charts"
import { useAdminQuery } from "@/hooks/use-admin-query"
import { getCategoryStats } from "@/lib/admin-api"
import { formatCategory } from "@/lib/format"

export function CategoryDirectory() {
  const { data, error, reload } = useAdminQuery(
    (token, signal) => getCategoryStats(token, signal),
    "categories"
  )

  return (
    <main className="flex flex-1 flex-col gap-5 bg-background p-4 pt-6 md:p-8 md:pt-7">
      <PageIntro
        eyebrow="Lessons"
        title="Categories"
        description="What members teach and book, per category. The list of categories is fixed."
      />

      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <p role="status" className="text-sm text-muted-foreground">Loading categories…</p>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[1fr_1.2fr]">
          <Card className="rounded-none shadow-none">
            <PanelHeading title="Bookings per category" description="All time, cancelled ones left out." />
            <CardContent className="p-4 md:p-5">
              <BarList
                unit="bookings"
                points={data.map((row) => ({ label: formatCategory(row.category), value: row.bookings }))}
              />
            </CardContent>
          </Card>

          <Card className="rounded-none shadow-none">
            <PanelHeading title="All categories" />
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Published lessons</TableHead>
                      <TableHead className="text-right">Teachers</TableHead>
                      <TableHead className="text-right">Bookings</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.map((row) => (
                      <TableRow key={row.category}>
                        <TableCell className="text-xs font-medium">{formatCategory(row.category)}</TableCell>
                        <TableCell className="text-right text-xs tabular-nums">{row.activeLessons}</TableCell>
                        <TableCell className="text-right text-xs tabular-nums">{row.teachers}</TableCell>
                        <TableCell className="text-right text-xs tabular-nums">{row.bookings}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </main>
  )
}
