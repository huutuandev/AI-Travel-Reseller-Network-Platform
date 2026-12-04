import { proxyBackend } from "@/lib/backend-proxy"

export async function GET(request: Request) {
  const incoming = new URL(request.url)
  const params = new URLSearchParams()
  for (const name of ["code", "state", "error"] as const) {
    const value = incoming.searchParams.get(name)
    if (value) params.set(name, value)
  }
  return proxyBackend(`/api/v1/reseller/social-accounts/tiktok/callback?${params}`)
}
