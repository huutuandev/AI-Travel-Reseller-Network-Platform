import { proxyBackend } from "@/lib/backend-proxy"

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization")
  if (!authorization) {
    return Response.json({ success: false, message: "Sign in with a reseller account first." }, { status: 401 })
  }
  const returnTo = new URL(request.url).searchParams.get("returnTo")
  const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""
  return proxyBackend(`/api/v1/reseller/social-accounts/tiktok/oauth-url${query}`, {
    headers: { authorization },
  })
}
