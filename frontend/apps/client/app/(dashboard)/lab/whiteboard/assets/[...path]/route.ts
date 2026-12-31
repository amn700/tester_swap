import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

export const dynamic = "force-static"
export const dynamicParams = false

const PACKAGE_DIR = path.join(
  process.cwd(),
  "node_modules/@excalidraw/excalidraw/dist/prod"
)

export async function generateStaticParams() {
  const files = await readdir(path.join(PACKAGE_DIR, "fonts"), {
    recursive: true,
  })
  return files
    .filter((file) => file.endsWith(".woff2"))
    .map((file) => ({ path: ["fonts", ...file.split(path.sep)] }))
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params
  const font = await readFile(path.join(PACKAGE_DIR, ...segments))
  return new Response(new Uint8Array(font), {
    headers: {
      "Content-Type": "font/woff2",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}
