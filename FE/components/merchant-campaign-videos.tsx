"use client"

import { useEffect, useRef, useState } from "react"
import { Play, Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import { merchantApi } from "@/lib/merchant/api"

type CampaignVideo = { id: string; title: string; originalFileName: string; mediaType: string; fileSizeBytes: number; createdAt: string }

export function MerchantCampaignVideos({ campaignId }: { campaignId: string }) {
  const [videos, setVideos] = useState<CampaignVideo[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const urlsRef = useRef<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  useEffect(() => {
    let cancelled = false
    merchantApi.campaignVideos(campaignId).then((data) => {
      if (!cancelled) setVideos(data as CampaignVideo[])
    }).catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "Không tải được video campaign.") })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [campaignId])
  useEffect(() => () => urlsRef.current.forEach((url) => URL.revokeObjectURL(url)), [])
  async function preview(video: CampaignVideo) {
    if (urls[video.id]) return
    try {
      const blob = await merchantApi.campaignVideoFile(video.id)
      const url = URL.createObjectURL(blob)
      urlsRef.current.push(url)
      setUrls((current) => ({ ...current, [video.id]: url }))
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không mở được video.") }
  }
  return <section className="space-y-3 border-t pt-5">
    <div className="flex items-center gap-2"><Video className="size-5 text-teal-800"/><h3 className="font-semibold">Video campaign</h3></div>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {loading ? <p className="text-sm text-slate-500">Đang tải video…</p> : videos.length ? <div className="space-y-3">{videos.map((video) => <article key={video.id} className="rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{video.title}</p><p className="text-xs text-slate-500">{video.originalFileName} · {(video.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB</p></div>{!urls[video.id] && <Button size="sm" variant="outline" onClick={() => void preview(video)}><Play className="size-4"/>Xem video</Button>}</div>{urls[video.id] && <video className="mt-3 max-h-[420px] w-full rounded-lg bg-black" controls preload="metadata" src={urls[video.id]}/> }</article>)}</div> : <p className="text-sm text-slate-500">Chưa có video nào được thêm vào campaign này.</p>}
  </section>
}
