import { useId } from "react"
import { cn } from "cn"

const WIDTH = 1280
const HEIGHT = 800
const TILE = 120
const ROW = 66
const ROWS = Math.ceil(HEIGHT / ROW) + 1

const LANES = [
  {
    d: "M20 33H84M72 22L84 33L72 44",
    stroke: "rgba(108,99,255,.18)",
    from: "0 0",
    to: `${TILE} 0`,
    dur: "6s",
  },
  {
    d: "M36 33H100M48 22L36 33L48 44",
    stroke: "rgba(69,214,181,.22)",
    from: `${TILE} 0`,
    to: "0 0",
    dur: "7s",
  },
]

function Field({ id, animated }: { id: string; animated: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn(
        "absolute inset-0 size-full",
        animated ? "motion-reduce:hidden" : "hidden motion-reduce:block"
      )}
    >
      <defs>
        {LANES.map((lane, index) => (
          <pattern
            key={index}
            id={`${id}-${index}`}
            width={TILE}
            height={ROW}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={lane.d}
              fill="none"
              stroke={lane.stroke}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {animated && (
              <animateTransform
                attributeName="patternTransform"
                type="translate"
                from={lane.from}
                to={lane.to}
                dur={lane.dur}
                repeatCount="indefinite"
              />
            )}
          </pattern>
        ))}
      </defs>
      {Array.from({ length: ROWS }, (_, row) => (
        <rect
          key={row}
          y={row * ROW}
          width={WIDTH}
          height={ROW}
          fill={`url(#${id}-${row % 2})`}
        />
      ))}
    </svg>
  )
}

export function FlowFieldBackground({
  className,
  veil = true,
}: {
  className?: string
  veil?: boolean
}) {
  const id = `flow${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className
      )}
    >
      <Field id={`${id}a`} animated />
      <Field id={`${id}s`} animated={false} />
      {veil && <div className="absolute inset-0 bg-background/40" />}
    </div>
  )
}
