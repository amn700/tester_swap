import { ApiError } from "@/lib/api-client"

export function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status !== 0 && error.status < 500) {
    return error.message
  }
  return fallback
}
