const configuredBackendUrl = (process.env.BACKEND_API_BASE_URL || process.env.BACKEND_API_URL)?.trim()
const backendUrls = configuredBackendUrl
  ? [configuredBackendUrl.replace(/\/$/, "")]
  : ["http://localhost:8080", "http://backend:8080"]
const allowedPrefixes = ["api/v1/auth", "api/v1/merchant", "api/v1/admin", "api/v1/reseller", "api/v1/public/tracking-links"]

async function proxy(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  const apiPath = path.join("/")
  if (!allowedPrefixes.some((prefix) => apiPath === prefix || apiPath.startsWith(`${prefix}/`))) {
    return Response.json({ success: false, message: "Unsupported API route." }, { status: 404 })
  }

  const incomingUrl = new URL(request.url)
  const headers = new Headers()
  for (const name of ["accept", "authorization", "content-type", "idempotency-key"]) {
  const videoUpload = /^api\/v1\/merchant\/products\/[\da-f-]+\/videos(?:\/[\da-f-]+)?$/i.test(apiPath)
    && (request.method === "POST" || request.method === "PUT")
  for (const name of ["accept", "authorization", "content-type"]) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  const body = videoUpload ? request.body
    : request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer()
  const targets = videoUpload && !configuredBackendUrl
    ? [process.env.BACKEND_API_URL || "http://localhost:8080"]
    : backendUrls
  for (const backendUrl of targets) {
    try {
      const init: RequestInit & { duplex?: "half" } = {
        method: request.method,
        headers,
        body,
        cache: "no-store",
        ...(videoUpload ? { duplex: "half", signal: request.signal } : {}),
      }
      const upstream = await fetch(`${backendUrl}/${apiPath}${incomingUrl.search}`, init)
      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
          "Cache-Control": "no-store",
        },
      })
    } catch {
      // Support both a local Next.js process and the frontend container in Compose.
    }
  }
  return Response.json({ success: false, message: "Backend service is unavailable." }, { status: 502 })
}

export const GET = proxy
export const POST = proxy
export const PUT = proxy
export const PATCH = proxy
export const DELETE = proxy
