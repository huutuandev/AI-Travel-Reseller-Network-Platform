"use client"

import { useCallback, useEffect, useState, type FormEvent } from "react"
import { Check, Eye, RefreshCw, X, ArrowRight, FileText, ExternalLink, Play, Upload, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { formatAdminDate, platformAdminApi } from "@/lib/platform-admin-api"
import type { AdminPage, CampaignVideo, SupportRequest } from "@/lib/platform-admin-api"

const statuses = [{ value: "", label: "Tất cả trạng thái" }, { value: "PENDING", label: "Đang chờ" }, { value: "IN_PROGRESS", label: "Đang xử lý" }, { value: "COMPLETED", label: "Hoàn thành" }, { value: "REJECTED", label: "Từ chối" }, { value: "CANCELLED", label: "Đã thu hồi" }]
const statusLabel = (status: string) => statuses.find((item) => item.value === status)?.label ?? status
const statusClass = (status: string) => status === "COMPLETED" ? "bg-emerald-50 text-emerald-800" : status === "IN_PROGRESS" ? "bg-sky-50 text-sky-800" : status === "REJECTED" || status === "CANCELLED" ? "bg-slate-100 text-slate-700" : "bg-amber-50 text-amber-900"

export default function SupportRequestsPage() {
  const [data, setData] = useState<AdminPage<SupportRequest> | null>(null)
  const [status, setStatus] = useState("")
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<SupportRequest | null>(null)
  const [showCampaignDetail, setShowCampaignDetail] = useState(false)
  const [videos, setVideos] = useState<CampaignVideo[]>([])
  const [videoTitle, setVideoTitle] = useState("")
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoPreviewUrl, setVideoPreviewUrl] = useState("")
  const [adminNote, setAdminNote] = useState("")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  useEffect(() => () => { if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl) }, [videoPreviewUrl])
  const load = useCallback(async () => {
    setLoading(true); setError("")
    try { setData(await platformAdminApi.supportRequests({ page, size: 10, status })) }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải yêu cầu hỗ trợ.") }
    finally { setLoading(false) }
  }, [page, status])
  useEffect(() => { void load() }, [load])
  async function view(item: SupportRequest) {
    setSelected(item); setAdminNote(item.adminNote ?? ""); setShowCampaignDetail(false); setVideoTitle(""); setVideoFile(null); setVideoPreviewUrl(""); setVideos([]); setError("")
    try { setVideos(await platformAdminApi.supportVideos(item.id)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không tải được video campaign.") }
  }
  function closeDetails() { setSelected(null); setVideoPreviewUrl("") }
  async function update(nextStatus: string) {
    if (!selected) return
    setBusy(true); setError(""); setNotice("")
    try { await platformAdminApi.updateSupportRequest(selected.id, nextStatus, adminNote); setNotice("Đã cập nhật yêu cầu."); closeDetails(); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật yêu cầu.") }
    finally { setBusy(false) }
  }
  async function uploadVideo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected || !videoFile) return
    const form = event.currentTarget
    setBusy(true); setError("")
    try {
      const video = await platformAdminApi.uploadSupportVideo(selected.id, videoTitle, videoFile)
      setVideos((current) => [video, ...current]); setVideoTitle(""); setVideoFile(null)
      form.reset()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải video lên.") }
    finally { setBusy(false) }
  }
  async function previewVideo(video: CampaignVideo) {
    setError("")
    try {
      const blob = await platformAdminApi.supportVideoFile(video.id)
      const nextUrl = URL.createObjectURL(blob)
      setVideoPreviewUrl((current) => { if (current) URL.revokeObjectURL(current); return nextUrl })
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không mở được video.") }
  }
  async function deleteVideo(video: CampaignVideo) {
    if (!window.confirm(`Xóa video “${video.title}” khỏi campaign?`)) return
    setBusy(true); setError("")
    try { await platformAdminApi.deleteSupportVideo(video.id); setVideos((current) => current.filter((item) => item.id !== video.id)); setVideoPreviewUrl("") }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể xóa video.") }
    finally { setBusy(false) }
  }
  const items = data?.content ?? []
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">Vận hành nền tảng</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Yêu cầu hỗ trợ</h1><p className="mt-1 text-sm text-slate-500">Tiếp nhận yêu cầu sản xuất video và xem thông tin campaign liên quan.</p></div><Badge variant="outline" className="bg-white px-3 py-1.5">{loading ? "…" : `${data?.totalElements ?? 0} yêu cầu`}</Badge></div>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
    <Card className="border-slate-200/80 shadow-sm"><CardContent className="space-y-4"><div className="flex flex-wrap gap-3"><select aria-label="Lọc trạng thái" value={status} onChange={(event) => { setStatus(event.target.value); setPage(0) }} className="h-9 rounded-md border border-input bg-background px-3 text-sm">{statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`}/>Làm mới</Button></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="pb-3 font-medium">Merchant</th><th className="pb-3 font-medium">Campaign / sản phẩm</th><th className="pb-3 font-medium">Ngày gửi</th><th className="pb-3 font-medium">Trạng thái</th><th className="pb-3 font-medium">Chi tiết</th></tr></thead><tbody>{items.map((item) => <tr key={item.id} className="border-b last:border-0"><td className="py-3.5"><strong className="block font-medium">{item.merchantName}</strong><span className="text-xs text-slate-500">{item.merchantEmail}</span></td><td className="py-3.5"><strong className="block font-medium">{item.campaignTitle}</strong><span className="text-xs text-slate-500">{item.productTitle}</span></td><td className="py-3.5 text-slate-600">{formatAdminDate(item.createdAt)}</td><td className="py-3.5"><Badge className={statusClass(item.status)}>{statusLabel(item.status)}</Badge></td><td className="py-3.5"><Button size="sm" variant="outline" onClick={() => view(item)}><Eye className="size-4"/>Xem chi tiết</Button></td></tr>)}</tbody></table>{!loading && items.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Không có yêu cầu phù hợp.</p>}</div>
      <div className="flex items-center justify-between text-sm text-slate-500"><span>Hiển thị {items.length} / {data?.totalElements ?? 0} yêu cầu</span><div className="flex items-center gap-3"><Button variant="outline" size="sm" disabled={loading || page <= 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>Trước</Button><span>Trang {(data?.number ?? page) + 1} / {Math.max(1, data?.totalPages ?? 1)}</span><Button variant="outline" size="sm" disabled={loading || page + 1 >= (data?.totalPages ?? 1)} onClick={() => setPage((value) => value + 1)}>Sau</Button></div></div>
    </CardContent></Card>
    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDetails() }}><Card role="dialog" aria-modal="true" aria-labelledby="support-detail-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border-slate-200 shadow-xl"><CardHeader className="flex flex-row items-start justify-between"><div><CardTitle id="support-detail-title">Chi tiết yêu cầu hỗ trợ</CardTitle><CardDescription>{selected.campaignTitle} · {selected.merchantName}</CardDescription></div><Button size="icon" variant="ghost" aria-label="Đóng" onClick={closeDetails}><X className="size-4"/></Button></CardHeader><CardContent className="space-y-5"><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Campaign được yêu cầu</p><p className="mt-1 font-medium">{selected.campaignTitle}</p><p className="text-sm text-slate-600">{selected.productTitle} · {selected.campaignStatus}</p><Button size="sm" variant="outline" className="mt-3" onClick={() => setShowCampaignDetail((value) => !value)}><FileText className="size-4"/>{showCampaignDetail ? "Ẩn chi tiết chiến dịch" : "Xem chi tiết chiến dịch"}<ArrowRight className={`size-4 transition-transform ${showCampaignDetail ? "rotate-90" : ""}`}/></Button></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Merchant</p><p className="mt-1 font-medium">{selected.merchantName}</p><p className="text-sm text-slate-600">{selected.merchantEmail}</p></div></div>{showCampaignDetail && <div className="space-y-4 rounded-xl border border-slate-200 p-4"><div><h3 className="font-semibold text-slate-900">{selected.campaignTitle}</h3><p className="mt-1 text-sm text-slate-500">Chi tiết chiến dịch do Merchant cung cấp</p></div><div className="grid gap-4 sm:grid-cols-2"><div><p className="text-xs text-slate-500">Sản phẩm</p><p className="mt-1 text-sm font-medium">{selected.productTitle}</p></div><div><p className="text-xs text-slate-500">Trạng thái</p><p className="mt-1 text-sm font-medium">{selected.campaignStatus}</p></div><div><p className="text-xs text-slate-500">Hoa hồng</p><p className="mt-1 text-sm font-medium">{selected.campaignCommissionType === "PERCENTAGE" ? `${selected.campaignCommissionRate}%` : `${selected.campaignCommissionRate} ${selected.campaignCommissionCurrency ?? ""}`}</p></div><div><p className="text-xs text-slate-500">Thời gian</p><p className="mt-1 text-sm font-medium">{selected.campaignStartDate ? formatAdminDate(selected.campaignStartDate) : "Chưa đặt ngày bắt đầu"} – {selected.campaignEndDate ? formatAdminDate(selected.campaignEndDate) : "Chưa đặt ngày kết thúc"}</p></div></div><div className="border-t pt-4"><p className="text-sm font-semibold">Mô tả chiến dịch</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{selected.campaignDescription || "Merchant chưa cung cấp mô tả."}</p></div><div className="border-t pt-4"><p className="text-sm font-semibold">Điều khoản tham gia</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{selected.campaignTermsText || "Campaign không có điều khoản bổ sung."}</p></div></div>}<div className="space-y-3 rounded-xl border border-teal-100 bg-teal-50/40 p-4"><div><h3 className="font-semibold">Tạo và gắn video vào campaign</h3><p className="mt-1 text-sm text-slate-600">Tạo video trong Google Flow, sau đó tải tệp MP4 hoặc WebM về đây để gắn vào campaign này.</p></div><a href="https://flow.google.com/shared/tool/e9a9b521-d33c-471c-a184-6cabc64a6601" target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md border border-teal-200 bg-white px-3 text-sm font-medium text-teal-900 hover:bg-teal-50"><ExternalLink className="size-4"/>Mở Google Flow</a>{selected.status === "IN_PROGRESS" ? <form onSubmit={(event) => void uploadVideo(event)} className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]"><input aria-label="Tên video" required maxLength={255} value={videoTitle} onChange={(event) => setVideoTitle(event.target.value)} placeholder="Tên video" className="h-10 rounded-md border border-input bg-white px-3 text-sm"/><input aria-label="Tệp video MP4 hoặc WebM" required type="file" accept="video/mp4,.mp4,video/webm,.webm" onChange={(event) => setVideoFile(event.target.files?.[0] ?? null)} className="h-10 min-w-0 rounded-md border border-input bg-white px-2 py-1.5 text-xs"/><Button type="submit" disabled={busy || !videoFile}><Upload className="size-4"/>Tải lên</Button></form> : <p className="text-xs text-amber-800">Hãy nhấn “Tiếp nhận” để chuyển yêu cầu sang Đang xử lý trước khi tải video lên.</p>}{videos.length > 0 && <div className="space-y-2 border-t border-teal-100 pt-3"><p className="text-sm font-medium">Video đã gắn ({videos.length})</p>{videos.map((video) => <div key={video.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white p-3"><div><p className="text-sm font-medium">{video.title}</p><p className="text-xs text-slate-500">{video.originalFileName} · {(video.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB</p></div><div className="flex gap-1"><Button type="button" size="sm" variant="outline" onClick={() => void previewVideo(video)}><Play className="size-4"/>Xem</Button><Button type="button" size="icon" variant="ghost" aria-label="Xóa video" disabled={busy} onClick={() => void deleteVideo(video)}><Trash2 className="size-4 text-rose-700"/></Button></div></div>)}</div>}{videoPreviewUrl && <video className="max-h-[360px] w-full rounded-lg bg-black" controls autoPlay src={videoPreviewUrl}/>}</div><div><p className="mb-2 text-sm font-medium">Mô tả yêu cầu video</p><p className="whitespace-pre-wrap rounded-lg border p-4 text-sm leading-6 text-slate-700">{selected.description}</p></div><label className="block space-y-2 text-sm font-medium">Ghi chú phản hồi cho Merchant<Textarea rows={3} maxLength={5000} value={adminNote} onChange={(event) => setAdminNote(event.target.value)} disabled={!['PENDING', 'IN_PROGRESS'].includes(selected.status)}/></label><div className="flex flex-wrap justify-end gap-2">{selected.status === "PENDING" && <Button variant="outline" disabled={busy} onClick={() => void update("IN_PROGRESS")}>Tiếp nhận</Button>}{selected.status === "IN_PROGRESS" && <><Button variant="outline" disabled={busy} onClick={() => void update("REJECTED")}><X className="size-4"/>Từ chối</Button><Button disabled={busy} onClick={() => void update("COMPLETED")} className="bg-teal-800 hover:bg-teal-900"><Check className="size-4"/>Hoàn thành</Button></>}</div></CardContent></Card></div>}
  </div>
}
