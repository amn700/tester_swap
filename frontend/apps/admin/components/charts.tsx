"use client"

import { useId } from "react"

const BAR = "bg-[#16776e] dark:bg-[#71c7b7]"

export type Point = { label: string; value: number }

function niceMax(max: number) {
  if (max <= 1) return 1
  const power = 10 ** Math.floor(Math.log10(max))
  const step = [1, 2, 5, 10].find((factor) => factor * power >= max) ?? 10
  return step * power
}

export function ColumnChart({
  title,
  points,
  unit,
}: {
  title: string
  points: Point[]
  unit: string
}) {
  const id = useId()
  const top = niceMax(Math.max(0, ...points.map((point) => point.value)))
  const total = points.reduce((sum, point) => sum + point.value, 0)

  return (
    <figure className="flex flex-col gap-2" aria-labelledby={`${id}-title`}>
      <figcaption className="flex items-baseline justify-between gap-2">
        <span id={`${id}-title`} className="text-xs font-medium">{title}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{total} in all</span>
      </figcaption>
      <div className="flex gap-2">
        <div aria-hidden className="flex h-28 flex-col justify-between text-right text-[10px] text-muted-foreground tabular-nums">
          <span>{top}</span>
          <span>0</span>
        </div>
        <div className="relative h-28 flex-1 border-b border-border">
          <div aria-hidden className="absolute inset-x-0 top-0 border-t border-border/60" />
          <ol className="absolute inset-0 flex items-end gap-[2px]">
            {points.map((point) => (
              <li
                key={point.label}
                className="group relative flex h-full min-w-0 flex-1 items-end justify-center"
                tabIndex={0}
                aria-label={`${point.label}: ${point.value} ${unit}`}
              >
                <span
                  className={`block w-full max-w-6 rounded-t-[4px] ${BAR} transition-opacity group-hover:opacity-80`}
                  style={{ height: `${(point.value / top) * 100}%`, minHeight: point.value > 0 ? 2 : 0 }}
                />
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 border bg-popover px-2 py-1 text-[11px] whitespace-nowrap text-popover-foreground shadow-sm group-hover:block group-focus-visible:block">
                  {point.label}: <span className="font-semibold tabular-nums">{point.value}</span> {unit}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div aria-hidden className="flex justify-between pl-6 text-[10px] text-muted-foreground">
        <span>{points[0]?.label}</span>
        <span>{points.at(-1)?.label}</span>
      </div>
      <TableView points={points} unit={unit} />
    </figure>
  )
}

export function BarList({ points, unit }: { points: Point[]; unit: string }) {
  const top = Math.max(1, ...points.map((point) => point.value))
  return (
    <ol className="flex flex-col gap-2">
      {points.map((point) => (
        <li key={point.label} className="grid grid-cols-[minmax(7rem,10rem)_1fr] items-center gap-3 text-xs">
          <span className="truncate">{point.label}</span>
          <span className="flex items-center gap-2" aria-label={`${point.value} ${unit}`}>
            <span
              className={`h-3 max-w-full rounded-r-[4px] ${BAR}`}
              style={{ width: `${(point.value / top) * 100}%`, minWidth: point.value > 0 ? 2 : 0 }}
            />
            <span className="text-muted-foreground tabular-nums">{point.value}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

function TableView({ points, unit }: { points: Point[]; unit: string }) {
  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-muted-foreground">Show as a table</summary>
      <table className="mt-2 w-full max-w-xs">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="font-normal">Day</th>
            <th className="text-right font-normal capitalize">{unit}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.label}>
              <td>{point.label}</td>
              <td className="text-right tabular-nums">{point.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
