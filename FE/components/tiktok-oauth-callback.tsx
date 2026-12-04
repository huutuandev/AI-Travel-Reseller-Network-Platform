"use client"

import { useEffect, useRef } from "react"
import { TIKTOK_OAUTH_RETURN_KEY, type TikTokOAuthReturn } from "@/lib/tiktok-oauth"

export function TikTokOAuthCallback({ code, state, error }: { code?: string; state?: string; error?: string }) {
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const saved = window.sessionStorage.getItem(TIKTOK_OAUTH_RETURN_KEY)
    window.sessionStorage.removeItem(TIKTOK_OAUTH_RETURN_KEY)
    let pending: TikTokOAuthReturn | null = null
    try {
      pending = saved ? JSON.parse(saved) as TikTokOAuthReturn : null
    } catch {
      // An invalid saved path must not affect the callback.
    }

    const returnUrl = new URL("/reseller/my-campaigns", window.location.origin)
    if (pending && pending.state === state && pending.returnTo) {
      const requested = new URL(pending.returnTo, window.location.origin)
      if (requested.origin === window.location.origin && requested.pathname.startsWith("/reseller/")) {
        returnUrl.pathname = requested.pathname
        returnUrl.search = requested.search
        returnUrl.hash = requested.hash
      }
    }

    // Remove the one-time authorization code from browser history immediately.
    window.history.replaceState(window.history.state, "", "/")

    async function complete() {
      let outcome = "failed"
      let failureReason = "Không nhận được thông tin xác thực từ TikTok. Hãy thử lại trong cùng trình duyệt."
      if (state && (code || error)) {
        try {
          const params = new URLSearchParams({ state })
          if (code) params.set("code", code)
          if (error) params.set("error", error)
          const response = await fetch(`/api/backend/reseller/tiktok/callback?${params}`, { cache: "no-store" })
          const result = await response.json() as { success?: boolean; message?: string; data?: { returnTo?: string } }
          if (response.ok && result.success) {
            outcome = "connected"
            if (result.data?.returnTo) {
              const target = new URL(result.data.returnTo)
              if (target.pathname.startsWith("/reseller/") &&
                  (target.origin === window.location.origin ||
                    (target.protocol === "http:" && ["localhost", "127.0.0.1"].includes(target.hostname) && target.port === "3001"))) {
                returnUrl.href = target.href
              }
            }
          } else {
            failureReason = result.message || "Không thể hoàn tất kết nối TikTok."
          }
        } catch {
          failureReason = "Không thể liên hệ backend để hoàn tất kết nối TikTok."
        }
      }
      returnUrl.searchParams.set("tiktok", outcome)
      if (outcome === "failed") returnUrl.searchParams.set("tiktokError", failureReason)
      window.location.replace(returnUrl.toString())
    }

    void complete()
  }, [code, state, error])

  return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-center text-slate-700"><p role="status">Completing TikTok connection...</p></main>
}
