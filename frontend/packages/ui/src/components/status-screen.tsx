import { Card, CardContent } from "./card"
import { FlowFieldBackground } from "./flow-field-background"
import { Spinner } from "./spinner"

export type StatusProps = {
  eyebrow?: string
  title: string
  description: React.ReactNode
  children?: React.ReactNode
  busy?: boolean
}

function StatusText({ eyebrow, title, description, busy }: StatusProps) {
  return (
    <div className="flex max-w-md flex-col items-center gap-2 self-center">
      {busy ? (
        <Spinner />
      ) : (
        eyebrow && (
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">
            {eyebrow}
          </p>
        )
      )}
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
    </div>
  )
}

export function StatusScreen({
  logo,
  ...props
}: StatusProps & {
  logo: React.ReactNode
}) {
  return (
    <div className="relative isolate flex min-h-svh flex-col items-center justify-center bg-background p-6 md:p-10">
      <FlowFieldBackground className="fixed z-0" />
      <main
        aria-busy={props.busy || undefined}
        className="relative z-10 w-full max-w-2xl"
      >
        <Card className="p-0">
          <CardContent
            role={props.busy ? "status" : undefined}
            className="flex min-h-96 flex-col items-center justify-center gap-6 px-6 py-12 text-center md:px-16"
          >
            {logo}
            <StatusText {...props} />
            {props.children && (
              <div className="flex flex-wrap justify-center gap-2">
                {props.children}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export function StatusPanel(props: StatusProps) {
  return (
    <div className="flex min-h-[60svh] flex-1 items-center justify-center">
      <Card
        aria-busy={props.busy || undefined}
        role={props.busy ? "status" : undefined}
        className="w-full max-w-md"
      >
        <CardContent className="flex flex-col gap-6">
          <StatusText {...props} />
          {props.children && (
            <div className="flex flex-wrap gap-2">{props.children}</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
