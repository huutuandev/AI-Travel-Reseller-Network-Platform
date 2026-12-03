"use client"

import { useEffect, useRef, useState } from "react"
import { Play, Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getDemoSession } from "@/lib/mock-auth"
import { merchantApi } from "@/lib/merchant/api"

type VideoRow = { id: string; title: string; originalFileName: string; fileSizeBytes: number; createdAt: string; campaignTitle: string; campaignId: string }

export function MerchantVideoLibrarySection() {
  const [videos, setVideos] = useState<VideoRow[]>([])
  const [selected, setSelected] = useState<VideoRow | null>(null)
  const [previewUrl, setPreviewUrl] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const previewRef = useRef("")
  useEffect(() => () => { if (previewRef.current) URL.revokeObjectURL(previewRef.current) }, [])
  useEffect(() => {
    if (getDemoSession()?.role !== "tenant") { setLoading(false); return }
    let cancelled = false
    async function load() {
      try {
        const items = await merchantApi.campaignVideoLibrary() as VideoRow[]
        if (!cancelled) setVideos(items)
      } catch (cause) { if (!cancelled) setError(cause instanceof Error ? cause.message : "Không tải được video campaign.") }
      finally { if (!cancelled) setLoading(false) }
    }
    void load()
    return () => { cancelled = true }
  }, [])
  async function play(video: VideoRow) {
    setError("")
    try {
      const blob = await merchantApi.campaignVideoFile(video.id)
      const url = URL.createObjectURL(blob)
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
      previewRef.current = url; setPreviewUrl(url); setSelected(video)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không mở được video.") }
  }
  return <Card className="border-emerald-200/80 shadow-sm"><CardHeader><CardTitle className="flex items-center gap-2"><Video className="size-5 text-emerald-800"/>Video campaign đã được Admin thêm</CardTitle></CardHeader><CardContent className="space-y-4">{error && <p role="alert" className="text-sm text-rose-700">{error}</p>}{loading ? <p className="text-sm text-slate-500">Đang tải video…</p> : videos.length ? <><div className="grid gap-3 md:grid-cols-2">{videos.map((video) => <article key={video.id} className="flex items-center justify-between gap-3 rounded-xl border p-3"><div className="min-w-0"><p className="truncate font-medium">{video.title}</p><p className="truncate text-xs text-slate-500">{video.campaignTitle} · {video.originalFileName}</p></div><Button size="sm" variant="outline" onClick={() => void play(video)}><Play className="size-4"/>Xem</Button></article>)}</div>{previewUrl && selected && <div className="space-y-2 border-t pt-4"><p className="font-medium">{selected.campaignTitle} · {selected.title}</p><video controls autoPlay preload="metadata" className="max-h-[480px] w-full rounded-xl bg-black" src={previewUrl}/></div>}</> : <p className="text-sm text-slate-500">Chưa có video nào được Admin gắn vào campaign.</p>}</CardContent></Card>
}
