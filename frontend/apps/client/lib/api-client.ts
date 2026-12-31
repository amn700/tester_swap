import { getFreshAccessToken, refreshAccessToken } from "./auth-client"
import { API_BASE_URL } from "./api-config"

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly path?: string
  ) {
    super(message)
    this.name = "ApiError"
  }
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

// Ids in the address bar can be anything. One that isn't an id can't exist, so
// this answers like the API would, without sending the request.
export function requireId(id: string, notFoundCode: string) {
  if (!UUID.test(id)) {
    throw new ApiError(404, notFoundCode, "Not found.")
  }
}

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  accessToken?: string | null
  json?: unknown
  formData?: FormData
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

async function getApiError(response: Response): Promise<ApiError> {
  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    return new ApiError(
      response.status,
      "HTTP_ERROR",
      `The API request failed with status ${response.status}.`
    )
  }

  if (!isRecord(payload)) {
    return new ApiError(
      response.status,
      "HTTP_ERROR",
      `The API request failed with status ${response.status}.`
    )
  }

  return new ApiError(
    response.status,
    typeof payload.code === "string" ? payload.code : "HTTP_ERROR",
    typeof payload.message === "string"
      ? payload.message
      : `The API request failed with status ${response.status}.`,
    typeof payload.path === "string" ? payload.path : undefined
  )
}

// Chrome logs every 4xx as a console error, so the API answers a refusal as a
// 200 with the error under "refused" (X-Refusal-As-Ok). This gives the answer
// its real status back, and the rest of this file handles it as before.
async function withRealStatus(response: Response): Promise<Response> {
  if (
    !response.ok ||
    !response.headers.get("content-type")?.includes("json")
  ) {
    return response
  }

  const payload: unknown = await response
    .clone()
    .json()
    .catch(() => null)
  if (!isRecord(payload) || !isRecord(payload.refused)) {
    return response
  }

  const { refused } = payload
  return Response.json(refused, {
    status: typeof refused.status === "number" ? refused.status : 400,
  })
}

async function sendRequest(
  path: string,
  {
    accessToken,
    json,
    formData,
    headers: requestHeaders,
    ...options
  }: ApiRequestOptions = {}
): Promise<Response> {
  const headers = new Headers(requestHeaders)
  headers.set("Accept", "application/json")
  headers.set("X-Refusal-As-Ok", "true")

  if (json !== undefined) {
    headers.set("Content-Type", "application/json")
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`)
  }

  const response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
    ...options,
    headers,
    body: json === undefined ? formData : JSON.stringify(json),
    cache: "no-store",
  })
  return withRealStatus(response)
}

async function sendWithRefresh(
  path: string,
  options?: ApiRequestOptions
): Promise<Response> {
  if (options?.accessToken && typeof window !== "undefined") {
    options = {
      ...options,
      accessToken: await getFreshAccessToken(options.accessToken),
    }
  }

  const response = await sendRequest(path, options)
  if (
    response.status !== 401 ||
    !options?.accessToken ||
    typeof window === "undefined"
  ) {
    return response
  }

  const error = await getApiError(response)
  if (error.code !== "UNAUTHENTICATED") {
    throw error
  }

  const refreshedToken = await refreshAccessToken()
  if (!refreshedToken) {
    throw error
  }

  return sendRequest(path, { ...options, accessToken: refreshedToken })
}

export async function apiRequest<T>(
  path: string,
  options?: ApiRequestOptions
): Promise<T> {
  const response = await sendWithRefresh(path, options)
  if (!response.ok) {
    throw await getApiError(response)
  }
  if (response.status === 204) {
    throw new ApiError(
      response.status,
      "UNEXPECTED_EMPTY_RESPONSE",
      "The API returned no content where JSON was expected.",
      path
    )
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError(
      response.status,
      "INVALID_RESPONSE",
      "The API returned an invalid JSON response.",
      path
    )
  }
}

export async function apiRequestNoContent(
  path: string,
  options?: ApiRequestOptions
): Promise<void> {
  const response = await sendWithRefresh(path, options)

  if (!response.ok) {
    throw await getApiError(response)
  }
  if (response.status !== 204) {
    throw new ApiError(
      response.status,
      "UNEXPECTED_RESPONSE",
      "The API returned content where no content was expected.",
      path
    )
  }
}
