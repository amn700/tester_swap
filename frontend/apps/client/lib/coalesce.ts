export function coalesce(run: () => void, delayMs: number) {
  let timer: ReturnType<typeof setTimeout> | null = null

  return {
    trigger() {
      if (timer !== null) clearTimeout(timer)
      timer = setTimeout(() => {
        timer = null
        run()
      }, delayMs)
    },
    cancel() {
      if (timer !== null) clearTimeout(timer)
      timer = null
    },
  }
}
