"use client"

import { useEffect, useRef, useState } from "react"
import { viText } from "@/lib/ui-text"
import { useParams, useRouter } from "next/navigation"

const visitStoragePrefix = "wayfarer-demo-visit:"

type BookingResponse = {
  success?: boolean
  message?: string
  data?: { productTitle?: string; bookingId?: string }
}

export default function TrackingLandingPage() {
  const params = useParams<{ trackingCode: string }>()
  const router = useRouter()
  const started = useRef(false)
  const [error, setError] = useState("")
  const code = Array.isArray(params.trackingCode) ? params.trackingCode[0] : params.trackingCode

  useEffect(() => {
    if (!code || started.current) return
    started.current = true

    const storageKey = `${visitStoragePrefix}${code}`
    let visitId = window.sessionStorage.getItem(storageKey)
    if (!visitId) {
      visitId = crypto.randomUUID()
      window.sessionStorage.setItem(storageKey, visitId)
    }

    void (async () => {
      try {
        const response = await fetch(`/api/backend/api/v1/public/tracking-links/${encodeURIComponent(code)}/visit`, {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json", "Idempotency-Key": visitId! },
        })
        const payload = await response.json().catch(() => null) as BookingResponse | null
        if (!response.ok || payload?.success === false || !payload?.data) {
          throw new Error(payload?.message || "This tracking link could not be opened. Please try again.")
        }

        const title = (payload.data.productTitle || "").toLowerCase()
        const product = title.includes("phu quoc") ? "phuquoc" : title.includes("hoi an") ? "hoian" : "halong"
        router.replace(`/storefront/product-detail?product=${product}&trackingCode=${encodeURIComponent(code)}&visitId=${encodeURIComponent(visitId!)}`)
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "This tracking link could not be opened. Please try again.")
        started.current = false
      }
    })()
  }, [code, router])

  return <main style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: 24, color: "#284c57", textAlign: "center" }}>
    <div><p>{viText(error || "Opening your journey")}</p>{error && <button type="button" onClick={() => { setError(""); started.current = false; window.location.reload() }}>{viText("Try again")}</button>}</div>
  </main>
}
