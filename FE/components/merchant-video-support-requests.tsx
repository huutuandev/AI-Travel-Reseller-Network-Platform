"use client"

import { useCallback, useEffect, useState } from "react"
import { LifeBuoy, RefreshCw, XCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getDemoSession } from "@/lib/mock-auth"
import { merchantApi } from "@/lib/merchant/api"

type SupportRequest = {
  id: string
  status: string
  description: string
  adminNote: string | null
  createdAt: string
  campaignTitle: string
  productTitle: string
}
type RequestPage = { content?: SupportRequest[]; items?: SupportRequest[] }

function splitRequestDescription(description: string) {
  const jsonStart = description.indexOf("{")
  if (jsonStart < 0) return { summary: description, ideaJson: null as string | null }

  try {
    const idea = JSON.parse(description.slice(jsonStart))
    return { summary: description.slice(0, jsonStart).trim(), ideaJson: JSON.stringify(idea, null, 2) }
  } catch {
    return { summary: description, ideaJson: null }
  }
}

const labels: Record<string, string> = {
  PENDING: "Đang chờ", IN_PROGRESS: "Đang xử lý", COMPLETED: "Hoàn thành", REJECTED: "Từ chối", CANCELLED: "Đã thu hồi",
}
const statusClass = (status: string) => status === "COMPLETED" ? "bg-emerald-50 text-emerald-800" : status === "IN_PROGRESS" ? "bg-sky-50 text-sky-800" : status === "REJECTED" || status === "CANCELLED" ? "bg-slate-100 text-slate-700" : "bg-amber-50 text-amber-900"

export function MerchantVideoSupportRequests({ refreshToken = 0 }: { refreshToken?: number }) {
  const [requests, setRequests] = useState<SupportRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  const load = useCallback(async () => {
    if (!getDemoSession()?.accessToken) {
      setRequests([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError("")
    try {
      const result = await merchantApi.supportRequests({ page: 0, size: 100 }) as RequestPage
      setRequests(result.content ?? result.items ?? [])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải yêu cầu video.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load, refreshToken])

  async function cancel(id: string) {
    if (!window.confirm("Thu hồi yêu cầu video đang chờ này?")) return
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await merchantApi.cancelSupportRequest(id)
      setNotice("Đã thu hồi yêu cầu video.")
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể thu hồi yêu cầu.")
    } finally {
      setBusy(false)
    }
  }

  return <Card className="border-slate-200/80 shadow-sm">
    <CardHeader className="flex flex-row items-center justify-between gap-3">
      <div><CardTitle className="flex items-center gap-2"><LifeBuoy className="size-5 text-teal-800"/>Yêu cầu tạo video</CardTitle><CardDescription className="mt-1">Theo dõi tiến độ xử lý và thu hồi yêu cầu đang chờ.</CardDescription></div>
      <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`}/>Làm mới</Button>
    </CardHeader>
    <CardContent className="space-y-3">
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {loading ? <p className="py-5 text-center text-sm text-slate-500">Đang tải yêu cầu…</p> : requests.map((request) => {
        const { summary, ideaJson } = splitRequestDescription(request.description)
        return <article key={request.id} className="rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{request.campaignTitle}</h3><p className="mt-1 text-xs text-slate-500">{request.productTitle} · {new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(request.createdAt))}</p></div><div className="flex items-center gap-2"><Badge className={statusClass(request.status)}>{labels[request.status] ?? request.status}</Badge>{request.status === "PENDING" && <Button size="sm" variant="outline" disabled={busy} onClick={() => void cancel(request.id)}><XCircle className="size-4"/>Thu hồi</Button>}</div></div>
          {summary && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{summary}</p>}
          {ideaJson && <details className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">Xem thông tin ý tưởng video</summary>
            <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words border-t border-slate-200 pt-3 text-xs leading-5 text-slate-600">{ideaJson}</pre>
          </details>}
          {request.adminNote && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600"><strong>Phản hồi admin:</strong> {request.adminNote}</p>}
        </article>
      })}
      {!loading && requests.length === 0 && <p className="py-5 text-center text-sm text-slate-500">Chưa có yêu cầu tạo video nào.</p>}
    </CardContent>
  </Card>
}
