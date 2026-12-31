import { Input } from "@workspace/ui/components/input"

import type { DiscoverFilters, TeacherResults } from "@/lib/discover-api"
import { formatCategory, LESSON_CATEGORIES } from "@/lib/lesson-categories"

import { PersonCard } from "./person-card"
import { LiveSearch } from "./live-search"

export function PeopleExplorer({
  results,
  filters,
  error,
}: {
  results: TeacherResults | null
  filters: DiscoverFilters
  error?: { code: string; message: string }
}) {
  return (
    <LiveSearch
      action="/dashboard/discover"
      className="flex flex-col gap-3"
      fields={
        <>
          <input type="hidden" name="view" value="people" />
          <div className="flex gap-2">
            <Input
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder="Search by name or by what they teach"
              aria-label="Search people by name or by what they teach"
              maxLength={100}
              className="h-11 flex-1 md:text-sm"
            />
          </div>
          <label className="grid w-fit gap-1 text-sm">
            Teaches
            <select
              name="category"
              defaultValue={filters.category}
              className="h-10 min-w-40 rounded-md border border-input bg-background px-3"
            >
              <option value="">Any category</option>
              {LESSON_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {formatCategory(category)}
                </option>
              ))}
            </select>
          </label>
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
          ) : results && results.teachers.length > 0 ? (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-semibold">
                  People teaching now
                </h2>
                <p className="text-sm text-muted-foreground">
                  {results.teachers.length}{" "}
                  {results.teachers.length === 1 ? "person" : "people"}
                </p>
              </div>
              <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {results.teachers.map((teacher) => (
                  <PersonCard key={teacher.id} teacher={teacher} />
                ))}
              </div>
              {!results.complete && (
                <p className="text-sm text-muted-foreground">
                  Showing people from the newest lessons. Search to find others.
                </p>
              )}
            </section>
          ) : (
            <p className="rounded-xl border border-dashed p-6 text-muted-foreground">
              Nobody with a published lesson matches this search.
            </p>
          )}
        </>
      }
    />
  )
}
