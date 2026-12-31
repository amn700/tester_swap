export function formatTime(date: string) {
  return new Intl.DateTimeFormat("en", { timeStyle: "short" }).format(
    new Date(date)
  )
}

export function formatDay(date: string) {
  if (isToday(date)) return "Today"
  const isThisYear = new Date(date).getFullYear() === new Date().getFullYear()
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: isThisYear ? undefined : "numeric",
  }).format(new Date(date))
}

export function isToday(date: string) {
  return new Date(date).toDateString() === new Date().toDateString()
}
