import { NextRequest } from "next/server"

import { BACKEND_API_URL } from "@/lib/api-config"
import { isAllowedBackendPath } from "@/lib/backend-path"

const FORWARDED_HEADERS = [
  "accept",
  "authorization",
  "content-type",
  "x-refusal-as-ok",
]

async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  if (!isAllowedBackendPath(path)) {
    return Response.json({ code: "NOT_FOUND", message: "Not found." }, { status: 404 })
  }
  const target = `${BACKEND_API_URL}/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`

  const headers = new Headers()
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  const hasBody = request.method !== "GET" && request.method !== "HEAD"

  let response: Response
  try {
    response = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
    })
  } catch {
    return Response.json(
      { code: "API_UNAVAILABLE", message: "Couldn’t reach SkillSwap. Check your connection and try again." },
      { status: 502 }
    )
  }

  const out = new Headers()
  const type = response.headers.get("content-type")
  if (type) out.set("content-type", type)
  return new Response(response.status === 204 ? null : response.body, {
    status: response.status,
    headers: out,
  })
}

export const GET = forward
export const POST = forward
export const PUT = forward
export const PATCH = forward
export const DELETE = forward
