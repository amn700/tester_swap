"use client"

import { useEffect, useRef, useTransition, type ReactNode } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { cn } from "@/lib/utils"

const TYPING_DELAY_MS = 300

function fillFromAddress(form: HTMLFormElement, query: URLSearchParams) {
  for (const field of form.elements) {
    if (field instanceof HTMLSelectElement) {
      const value = query.get(field.name)
      const known = [...field.options].some((option) => option.value === value)
      field.value = known ? value! : (field.options[0]?.value ?? "")
    } else if (field instanceof HTMLInputElement) {
      const value = query.get(field.name) ?? ""
      if (field.type === "checkbox") {
        field.checked = value === field.value
      } else if (field.type !== "hidden" && field.value.trim() !== value) {
        field.value = value
      }
    }
  }
}

export function LiveSearch({
  action,
  className,
  fields,
  results,
}: {
  action: string
  className?: string
  fields: ReactNode
  results: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const address = useSearchParams().toString()
  const formRef = useRef<HTMLFormElement>(null)
  const [isSearching, startTransition] = useTransition()
  const typingTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(typingTimer.current), [])

  // A link such as Discover in the sidebar changes the address, not the fields.
  useEffect(() => {
    if (isSearching || typingTimer.current !== undefined || !formRef.current) {
      return
    }
    fillFromAddress(formRef.current, new URLSearchParams(address))
  }, [address, isSearching])

  function search(form: HTMLFormElement) {
    window.clearTimeout(typingTimer.current)
    typingTimer.current = undefined
    const query = new URLSearchParams()
    for (const [name, value] of new FormData(form)) {
      if (typeof value === "string" && value.trim() !== "") {
        query.set(name, value.trim())
      }
    }
    const href = query.size > 0 ? `${pathname}?${query}` : pathname
    startTransition(() => router.replace(href, { scroll: false }))
  }

  return (
    <>
      <form
        ref={formRef}
        role="search"
        action={action}
        method="get"
        aria-busy={isSearching}
        className={className}
        onSubmit={(event) => {
          event.preventDefault()
          search(event.currentTarget)
        }}
        onChange={(event) => {
          const form = event.currentTarget
          const target = event.target
          if (
            target instanceof HTMLInputElement &&
            (target.type === "search" || target.type === "text")
          ) {
            window.clearTimeout(typingTimer.current)
            typingTimer.current = window.setTimeout(
              () => search(form),
              TYPING_DELAY_MS
            )
          } else {
            search(form)
          }
        }}
      >
        {fields}
      </form>
      <div
        className={cn(
          "flex flex-col gap-4 transition-opacity",
          isSearching && "opacity-60"
        )}
      >
        {results}
      </div>
    </>
  )
}
