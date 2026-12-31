import { SessionHistory } from "./_components/session-history"

export default function HistoryPage() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">History</h1>
        <p className="text-muted-foreground">
          Your past sessions in one place. Mark them as done and review them
          here.
        </p>
      </div>
      <SessionHistory />
    </div>
  )
}
