"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Play, Trash2, Upload, Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { merchantApi } from "@/lib/merchant/api"

type CampaignVideo = { id: string; title: string; originalFileName: string; mediaType: string; fileSizeBytes: number; createdAt: string }
const maxVideoBytes = 200 * 1024 * 1024

export function MerchantCampaignVideos({ campaignId, editable = false }: { campaignId: string; editable?: boolean }) {
  const [videos, setVideos] = useState<CampaignVideo[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const urlsRef = useRef<string[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await merchantApi.campaignVideos(campaignId)
      setVideos(data as CampaignVideo[])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được video campaign.")
    } finally {
      setLoading(false)
    }
  }, [campaignId])

  useEffect(() => { void load() }, [load])
  useEffect(() => () => urlsRef.current.forEach((url) => URL.revokeObjectURL(url)), [])

  async function preview(video: CampaignVideo) {
    if (urls[video.id]) return
    setError("")
    try {
      const blob = await merchantApi.campaignVideoFile(video.id)
      const url = URL.createObjectURL(blob)
      urlsRef.current.push(url)
      setUrls((current) => ({ ...current, [video.id]: url }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không mở được video.")
    }
  }

  async function upload() {
    if (!file || !title.trim()) return
    if (file.size > maxVideoBytes) {
      setError("Video không được vượt quá 200 MB.")
      return
    }
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await merchantApi.uploadCampaignVideo(campaignId, title.trim(), file)
      setTitle("")
      setFile(null)
      if (fileRef.current) fileRef.current.value = ""
      setNotice("Đã thêm video vào campaign.")
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được video lên.")
    } finally {
      setBusy(false)
    }
  }

  async function remove(video: CampaignVideo) {
    if (!window.confirm(`Xóa video “${video.title}” khỏi campaign?`)) return
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await merchantApi.deleteCampaignVideo(video.id)
      const url = urls[video.id]
      if (url) {
        URL.revokeObjectURL(url)
        urlsRef.current = urlsRef.current.filter((item) => item !== url)
        setUrls((current) => {
          const next = { ...current }
          delete next[video.id]
          return next
        })
      }
      setNotice("Đã xóa video khỏi campaign.")
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa video.")
    } finally {
      setBusy(false)
    }
  }

  return <section className="space-y-3 border-t pt-5">
    <div className="flex items-center gap-2"><Video className="size-5 text-teal-800"/><h3 className="font-semibold">Video campaign</h3></div>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
    {editable && <div className="grid gap-2 rounded-lg border bg-slate-50 p-3 sm:grid-cols-[1fr_1.4fr_auto]">
      <Input aria-label="Tên video" maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Tên video" className="bg-white" />
      <input ref={fileRef} aria-label="Tệp video MP4 hoặc WebM" type="file" accept="video/mp4,.mp4,video/webm,.webm" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="h-10 min-w-0 rounded-md border border-input bg-white px-2 py-1.5 text-xs" />
      <Button type="button" disabled={busy || loading || !file || !title.trim()} onClick={() => void upload()} className="bg-teal-800 hover:bg-teal-900"><Upload className="size-4"/>{busy ? "Đang tải…" : "Thêm video"}</Button>
    </div>}
    {loading ? <p className="text-sm text-slate-500">Đang tải video…</p> : videos.length ? <div className="space-y-3">{videos.map((video) => <article key={video.id} className="rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{video.title}</p><p className="text-xs text-slate-500">{video.originalFileName} · {(video.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB</p></div><div className="flex gap-2">{!urls[video.id] && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void preview(video)}><Play className="size-4"/>Xem video</Button>}{editable && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void remove(video)}><Trash2 className="size-4"/>Xóa</Button>}</div></div>{urls[video.id] && <video className="mt-3 max-h-[420px] w-full rounded-lg bg-black" controls preload="metadata" src={urls[video.id]}/>}</article>)}</div> : <p className="text-sm text-slate-500">Chưa có video nào được thêm vào campaign này.</p>}
  </section>
}
