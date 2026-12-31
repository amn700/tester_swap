import { ApiError } from "@/lib/api-client"
import {
  searchLessons,
  searchTeachers,
  type DiscoverFilters,
} from "@/lib/discover-api"

import type { ReactNode } from "react"

import { DiscoverExplorer } from "./_components/discover-explorer"
import { DiscoverTabs } from "./_components/discover-tabs"
import { PeopleExplorer } from "./_components/people-explorer"

type SearchParams = Record<string, string | string[] | undefined>

function getFirstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "")
}

function getPage(value: string) {
  const page = Number.parseInt(value, 10)
  return Number.isInteger(page) && page > 0 ? page : 0
}

function getSort(value: string): DiscoverFilters["sort"] {
  if (value === "SOONEST" || value === "TOP_RATED") {
    return value
  }
  return "NEWEST"
}

function getError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === "SEARCH_TOO_LONG") {
      return {
        code: error.code,
        message: "Search text must be 100 characters or fewer.",
      }
    }

    if (error.code === "INVALID_PARAMETER") {
      return {
        code: error.code,
        message: "One of the search filters is invalid. Check your selections.",
      }
    }

    return {
      code: error.code,
      message: `The search failed (${error.code}). Please try again.`,
    }
  }

  if (error instanceof TypeError) {
    return {
      code: "NETWORK_ERROR",
      message: "Couldn’t reach SkillSwap. Check your connection and try again.",
    }
  }

  throw error
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const rawVideoCall = getFirstValue(params.videoCall)
  const filters: DiscoverFilters = {
    q: getFirstValue(params.q),
    category: getFirstValue(params.category),
    videoCall:
      rawVideoCall === "true" || rawVideoCall === "false" ? rawVideoCall : "",
    availableOnly: getFirstValue(params.availableOnly) === "true",
    sort: getSort(getFirstValue(params.sort)),
    page: getPage(getFirstValue(params.page)),
  }

  if (getFirstValue(params.view) === "people") {
    const results = await searchTeachers(filters).then(
      (value) => ({ value, error: undefined }),
      (error: unknown) => ({ value: null, error: getError(error) })
    )

    return (
      <DiscoverPageContent view="people">
        <PeopleExplorer
          results={results.value}
          filters={filters}
          error={results.error}
        />
      </DiscoverPageContent>
    )
  }

  try {
    const results = await searchLessons(filters)

    return (
      <DiscoverPageContent>
        <DiscoverExplorer results={results} filters={filters} />
      </DiscoverPageContent>
    )
  } catch (error) {
    return (
      <DiscoverPageContent>
        <DiscoverExplorer
          results={null}
          filters={filters}
          error={getError(error)}
        />
      </DiscoverPageContent>
    )
  }
}

function DiscoverPageContent({
  view = "lessons",
  children,
}: {
  view?: "lessons" | "people"
  children: ReactNode
}) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Discover</h1>
        <p className="text-muted-foreground">
          {view === "people"
            ? "Meet the people who teach on SkillSwap and add them as friends."
            : "Find a lesson that matches what you want to learn."}
        </p>
      </div>
      <DiscoverTabs view={view} />
      {children}
    </div>
  )
}
