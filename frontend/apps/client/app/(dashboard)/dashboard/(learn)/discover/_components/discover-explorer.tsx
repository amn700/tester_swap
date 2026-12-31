import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import { formatCategory, LESSON_CATEGORIES } from "@/lib/lesson-categories"
import type { DiscoverFilters, DiscoverLesson, Page } from "@/lib/discover-api"

import { DiscoverLessonGrid } from "./discover-lesson-grid"
import { LiveSearch } from "./live-search"

function getPageHref(filters: DiscoverFilters, page: number) {
  const query = new URLSearchParams({
    page: String(page),
    sort: filters.sort,
  })

  if (filters.q) {
    query.set("q", filters.q)
  }
  if (filters.category) {
    query.set("category", filters.category)
  }
  if (filters.videoCall) {
    query.set("videoCall", filters.videoCall)
  }
  if (filters.availableOnly) {
    query.set("availableOnly", "true")
  }

  return `/dashboard/discover?${query}`
}

export function DiscoverExplorer({
  results,
  filters,
  error,
}: {
  results: Page<DiscoverLesson> | null
  filters: DiscoverFilters
  error?: { code: string; message: string }
}) {
  return (
    <LiveSearch
      action="/dashboard/discover"
      className="flex flex-col gap-3"
      fields={
        <>
          <div data-tutorial="discover-search" className="flex gap-2">
            <Input
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder="Search lessons or teachers"
              aria-label="Search lessons or teachers"
              maxLength={100}
              className="h-11 flex-1 md:text-sm"
            />
          </div>

          <div
            data-tutorial="discover-filters"
            className="flex flex-wrap items-end gap-3"
          >
            <label className="grid gap-1 text-sm">
              Category
              <select
                name="category"
                defaultValue={filters.category}
                className="h-10 min-w-40 rounded-md border border-input bg-background px-3"
              >
                <option value="">All categories</option>
                {LESSON_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {formatCategory(category)}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-sm">
              Format
              <select
                name="videoCall"
                defaultValue={filters.videoCall}
                className="h-10 min-w-36 rounded-md border border-input bg-background px-3"
              >
                <option value="">Any format</option>
                <option value="true">Video call</option>
                <option value="false">No video call</option>
              </select>
            </label>

            <label className="grid gap-1 text-sm">
              Sort by
              <select
                name="sort"
                defaultValue={filters.sort}
                className="h-10 min-w-36 rounded-md border border-input bg-background px-3"
              >
                <option value="NEWEST">Newest</option>
                <option value="SOONEST">Available soonest</option>
                <option value="TOP_RATED">Top rated</option>
              </select>
            </label>

            <label className="flex h-10 items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="availableOnly"
                value="true"
                defaultChecked={filters.availableOnly}
                className="size-4 accent-primary"
              />
              Has free times
            </label>
          </div>
        </>
      }
      results={
        <>
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-destructive/40 p-5 text-sm"
            >
              <p>{error.message}</p>
              <p className="mt-1 text-muted-foreground">
                Error code: {error.code}
              </p>
            </div>
          ) : results && results.content.length > 0 ? (
            <>
              <DiscoverLessonGrid
                lessons={results.content}
                total={results.page.totalElements}
              />

              {results.page.totalPages > 1 && (
                <nav
                  aria-label="Lesson search pages"
                  className="flex items-center justify-center gap-3"
                >
                  {results.page.number > 0 ? (
                    <Button
                      variant="outline"
                      nativeButton={false}
                      render={
                        <Link
                          href={getPageHref(filters, results.page.number - 1)}
                        >
                          Previous
                        </Link>
                      }
                    />
                  ) : (
                    <Button variant="outline" disabled>
                      Previous
                    </Button>
                  )}
                  <span className="text-sm text-muted-foreground">
                    Page {results.page.number + 1} of {results.page.totalPages}
                  </span>
                  {results.page.number + 1 < results.page.totalPages ? (
                    <Button
                      variant="outline"
                      nativeButton={false}
                      render={
                        <Link
                          href={getPageHref(filters, results.page.number + 1)}
                        >
                          Next
                        </Link>
                      }
                    />
                  ) : (
                    <Button variant="outline" disabled>
                      Next
                    </Button>
                  )}
                </nav>
              )}
            </>
          ) : (
            <p className="rounded-xl border border-dashed p-6 text-muted-foreground">
              No published lessons match these filters.
            </p>
          )}
        </>
      }
    />
  )
}
