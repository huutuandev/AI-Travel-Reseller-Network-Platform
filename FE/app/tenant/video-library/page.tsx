"use client"

import { viText } from "@/lib/ui-text"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { Film, Play, Search, Sparkles, Upload, Video, WandSparkles, Clock3, MapPin, CircleDollarSign } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { VideoUploadDialog, isValidVideoFile } from "@/components/video-upload-dialog"
import { merchantApi, type MerchantVideoLibrary } from "@/lib/merchant/api"
import { storefrontJourneys } from "@/lib/storefront-data"

type VideoSource = "AI generated" | "Business upload"
type VideoAsset = {
  id: string
  title: string
  campaign: string
  source: VideoSource
  updated: string
  duration: string
  image: string | null
  productId?: string
  fileUrl?: string
  status?: "Ready" | "Draft preview"
}

const referenceVideoRates: Record<string, number> = { "5 seconds": 0.6, "10 seconds": 1.2, "15 seconds": 1.8, "30 seconds": 3.6, "60 seconds": 7.2 }
const assistedCreationFeePerVideo = 0.4
const googleFlowUrl = "https://flow.google.com/shared/tool/e9a9b521-d33c-471c-a184-6cabc64a6601"

const sampleVideos: VideoAsset[] = [
  { id: "v-01", title: "A weekend among the karsts", campaign: "Ha Long Bay Weekend Escape", source: "AI generated", updated: "Hôm nay · 10:42", duration: "0:32", image: storefrontJourneys[0].image },
  { id: "v-02", title: "Lanterns along the river", campaign: "Hoi An Lantern Season", source: "AI generated", updated: "Hôm qua · 15:18", duration: "0:27", image: storefrontJourneys[1].image },
]

export default function TenantVideoLibraryPage() {
  const [library, setLibrary] = useState<MerchantVideoLibrary>()
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [error, setError] = useState("")
  const [uploadOpen, setUploadOpen] = useState(false)
  const [productId, setProductId] = useState("")
  const [file, setFile] = useState<File>()
  const [progress, setProgress] = useState<number>()
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const [playing, setPlaying] = useState<{ id: string; url: string }>()
  const [filter, setFilter] = useState<"All videos" | VideoSource>("All videos")
  const [search, setSearch] = useState("")
  const [message, setMessage] = useState("")
  const [generatorOpen, setGeneratorOpen] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState(storefrontJourneys[0].key)
  const [videoStyle, setVideoStyle] = useState("Cinematic travel");
  const [videoLength, setVideoLength] = useState("30 seconds")
  const [videoCount, setVideoCount] = useState("1")
  const [assistedCreation, setAssistedCreation] = useState(false)
  const requestedVideoCount = Number(videoCount)
  const safeVideoCount = Number.isSafeInteger(requestedVideoCount) && requestedVideoCount >= 1 ? requestedVideoCount : 1
  const apiCostPerVideo = referenceVideoRates[videoLength] ?? referenceVideoRates["30 seconds"]
  const serviceFeePerVideo = assistedCreation ? assistedCreationFeePerVideo : 0
  const costPerVideo = apiCostPerVideo + serviceFeePerVideo
  const estimatedCost = costPerVideo * safeVideoCount
  const activeJourney = storefrontJourneys.find((journey) => journey.key === selectedCampaign) ?? storefrontJourneys[0]

  useEffect(() => {
    let active = true
    void merchantApi.videoLibrary().then(
      (data) => { if (active) setLibrary(data) },
      (failure: Error) => { if (active) setError(failure.message) },
    )
    return () => { active = false }
  }, [loadAttempt])

  const videos = useMemo(() => {
    const uploads = (library?.products ?? []).flatMap(({ productId, productTitle, video }): VideoAsset[] =>
      video ? [{
        id: video.id, productId, title: video.fileName, campaign: productTitle, source: "Business upload",
        updated: "Đã lưu", duration: `${Math.ceil(video.durationSeconds)} giây`,
        image: video.thumbnailUrl, fileUrl: playing?.id === video.id ? playing.url : undefined,
      }] : [])
    return [...uploads, ...sampleVideos]
  }, [library, playing])

  const filteredVideos = useMemo(() => videos.filter((video) => {
    const matchesSource = filter === "All videos" || video.source === filter
    const matchesSearch = `${video.title} ${video.campaign}`.toLowerCase().includes(search.trim().toLowerCase())
    return matchesSource && matchesSearch
  }), [filter, search, videos])

  async function run(action: () => Promise<void>) {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError("")
    setMessage("")
    try {
      await action()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Thao tác video thất bại.")
    } finally {
      inFlight.current = false
      setBusy(false)
      setProgress(undefined)
    }
  }

  function upload() {
    if (!library || !file || !productId) return
    if (!isValidVideoFile(file, library.maxBytes)) return
    void run(async () => {
      setProgress(0)
      const saved = await merchantApi.uploadProductVideo(productId, undefined, file, setProgress)
      setLibrary((current) => current && { ...current, products: current.products.map((product) =>
        product.productId === productId ? { ...product, video: saved } : product) })
      setUploadOpen(false)
      setFile(undefined)
      setProductId("")
      setFilter("All videos")
      setSearch("")
      setMessage("Đã tải video lên.")
    })
  }

  function play(video: VideoAsset) {
    if (!video.productId) return
    const product = video.productId
    void run(async () => {
      const link = await merchantApi.playProductVideo(product, video.id)
      setPlaying({ id: video.id, url: link.url })
    })
  }

  function remove(video: VideoAsset) {
    if (!video.productId || !window.confirm(`Xóa video “${video.title}” khỏi thư viện?`)) return
    const product = video.productId
    void run(async () => {
      await merchantApi.deleteProductVideo(product, video.id)
      setLibrary((current) => current && { ...current, products: current.products.map((entry) =>
        entry.productId === product ? { ...entry, video: null } : entry) })
      setPlaying((current) => current?.id === video.id ? undefined : current)
      setMessage("Đã xóa video.")
    })
  }


  const aiCount = videos.filter((video) => video.source === "AI generated").length
  const uploadCount = videos.filter((video) => video.source === "Business upload").length

  return <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-7">
    <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-emerald-50/80 p-5 shadow-sm sm:p-7">
      <div className="pointer-events-none absolute -right-10 -top-20 size-64 rounded-full bg-emerald-100/60 blur-3xl" />
      <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <div className="mb-3 inline-flex size-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200/80"><Film className="size-5" /></div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-800">{viText("Campaign media workspace")}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">{viText("Video library")}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{viText("Keep company videos and AI campaign creatives together, ready to review and reuse.")}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" className="h-10 gap-2 border-emerald-200 bg-white px-4 text-emerald-900 hover:bg-emerald-50" onClick={() => setGeneratorOpen(true)}><WandSparkles className="size-4" />{viText("AI generate video")}</Button>
          <Button className="h-10 gap-2 bg-emerald-800 px-4 text-white hover:bg-emerald-900" disabled={!library || busy} onClick={() => { setError(""); setUploadOpen(true) }}><Upload className="size-4" />{viText("Upload videos")}</Button>
        </div>
      </div>
      {!library && !error && <p role="status" className="relative mt-4 text-sm">Đang tải thư viện video…</p>}
      {error && !uploadOpen && <p role="alert" className="relative mt-4 text-sm text-rose-700">{error} {!library && <Button variant="outline" onClick={() => { setError(""); setLoadAttempt((attempt) => attempt + 1) }}>Thử lại</Button>}</p>}
      {message && <p role="status" className="relative mt-4 rounded-xl border border-emerald-200 bg-white/80 px-3 py-2 text-sm text-emerald-900">{message}</p>}
    </section>

    <section className="grid gap-4 sm:grid-cols-3" aria-label={viText("Video library summary")}>
      {[{ label: "All videos", value: videos.length, icon: Video, detail: "In your media library" }, { label: "AI generated", value: aiCount, icon: Sparkles, detail: "Video AI mẫu" }, { label: "Business uploads", value: uploadCount, icon: Upload, detail: "Added by your team" }].map(({ label, value, icon: Icon, detail }) => <Card key={label} className="border-slate-200/80 shadow-sm"><CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5"><div><p className="text-sm font-medium text-slate-500">{viText(label)}</p><p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{viText(detail)}</p></div><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100"><Icon className="size-5" /></span></CardContent></Card>)}
    </section>

    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div><h2 className="text-xl font-semibold tracking-tight text-slate-900">{viText("Your videos")}</h2><p className="mt-1 text-sm text-slate-500">{viText("Browse creative assets linked to your campaigns.")}</p></div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative block sm:w-72"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={viText("Search videos or campaigns")} className="h-10 bg-white pl-9" aria-label={viText("Search videos or campaigns")} /></label>
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1" aria-label={viText("Filter videos")}>
            {(["All videos", "AI generated", "Business upload"] as const).map((item) => <button key={item} type="button" onClick={() => setFilter(item)} aria-pressed={filter === item} className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${filter === item ? "bg-emerald-800 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"}`}>{item}</button>)}
          </div>
        </div>
      </div>

      {!library && !error ? <div aria-hidden className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((item) => <div key={item} className="rounded-2xl border bg-white motion-safe:animate-pulse">
          <div className="aspect-video rounded-t-2xl bg-slate-200" />
          <div className="space-y-3 p-4"><div className="h-4 w-2/3 rounded bg-slate-200" /><div className="h-3 w-1/2 rounded bg-slate-100" /></div>
        </div>)}
      </div> : filteredVideos.length ? <div className="grid grid-cols-1 auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3">{filteredVideos.map((video) => <Card key={video.id} className="group flex h-full min-w-0 flex-col overflow-hidden border-slate-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-900/5">
        <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-slate-100">
          {video.fileUrl ? <video src={video.fileUrl} className="size-full object-cover" controls preload="metadata" aria-label={video.title} playsInline onError={() => { setPlaying(undefined); setError("Không thể phát video. Hãy lấy liên kết mới.") }} /> : <>{video.image && (video.productId ? <video poster={video.image} className="size-full object-cover" preload="none" /> : <Image src={video.image} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />)}<span className="absolute inset-0 grid place-items-center bg-slate-950/10"><span className="grid size-12 place-items-center rounded-full border border-white/50 bg-white/90 text-emerald-900 shadow-lg"><Play className="ml-0.5 size-5 fill-current" /></span></span></>}
          <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold shadow-sm ${video.source === "AI generated" ? "bg-white/95 text-violet-800" : "bg-white/95 text-slate-700"}`}>{video.source === "AI generated" ? <Sparkles className="size-3.5" /> : <Upload className="size-3.5" />}{viText(video.source)}</span>
          {!video.fileUrl && <span className="absolute bottom-3 right-3 rounded-md bg-slate-950/75 px-2 py-1 text-xs font-medium text-white">{viText(video.duration)}</span>}
        </div>
        <CardContent className="flex min-w-0 flex-1 flex-col gap-3 p-4">
          <div><h3 className="truncate text-base font-semibold text-slate-900" title={viText(video.title)}>{viText(video.title)}</h3><p className="mt-1 truncate text-sm text-slate-500" title={viText(video.campaign)}>{viText(video.campaign)}</p></div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500"><span>{viText(video.updated)}</span><span className={`rounded-full px-2.5 py-1 font-medium ${video.status === "Draft preview" ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>{video.productId ? viText("Ready") : "Dữ liệu mẫu"}</span></div>
          {video.productId && <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={() => play(video)}>Xem video</Button><Button variant="outline" disabled={busy} onClick={() => remove(video)}>Xóa video</Button></div>}
        </CardContent>
      </Card>)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500"><Film className="size-5" /></span><h3 className="mt-4 font-semibold text-slate-900">{viText("No videos found")}</h3><p className="mt-1 text-sm text-slate-500">{viText("Try another search or choose a different video type.")}</p></div>}
    </section>

    <p className="text-center text-xs text-slate-400">Hai thẻ video AI là dữ liệu mẫu. Video doanh nghiệp được tải từ thư viện của bạn.</p>

    <VideoUploadDialog
      open={uploadOpen} library={library} productId={productId} onProductChange={setProductId}
      file={file} busy={busy} progress={progress} error={error} onUpload={upload}
      onFileChange={(selected) => {
        if (selected && library && !isValidVideoFile(selected, library.maxBytes)) {
          setFile(undefined)
          setError(`Chọn tệp MP4 khác rỗng, tối đa ${(library.maxBytes / 1_000_000).toLocaleString("vi-VN")} MB.`)
          return
        }
        setFile(selected)
        setError("")
      }}
      onOpenChange={(open) => {
        if (inFlight.current) return
        setUploadOpen(open)
        if (!open) { setFile(undefined); setProductId(""); setError("") }
      }}
    />

    <Dialog open={generatorOpen} onOpenChange={setGeneratorOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-0 sm:max-w-2xl">
        <div className="bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-5 sm:p-7">
          <DialogHeader className="pr-8">
            <div className="mb-1 grid size-11 place-items-center rounded-2xl bg-emerald-100 text-emerald-800"><WandSparkles className="size-5" /></div>
            <DialogTitle className="text-xl font-semibold text-slate-900">{viText("Create a campaign video")}</DialogTitle>
            <DialogDescription className="text-sm leading-6">{viText("Choose a campaign and set a direction. Its destination, experience details and campaign copy shape the video concept.")}</DialogDescription>
          </DialogHeader>

          <div className="mt-5 grid gap-5 md:grid-cols-[1fr_0.9fr]">
            <div className="space-y-4">
              <label className="block space-y-2 text-sm font-medium text-slate-700" htmlFor="video-campaign">{viText("Campaign")}
                <select id="video-campaign" value={selectedCampaign} onChange={(event) => setSelectedCampaign(event.target.value)} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15">
                  {storefrontJourneys.map((journey) => <option key={journey.key} value={journey.key}>{journey.title}</option>)}
                </select>
              </label>
              <label className="block space-y-2 text-sm font-medium text-slate-700" htmlFor="video-style">{viText("Creative style")}
                <select id="video-style" value={videoStyle} onChange={(event) => setVideoStyle(event.target.value)} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15">
                  <option>{viText("Cinematic travel")}</option><option>{viText("Social media upbeat")}</option><option>{viText("Quiet and premium")}</option>
                </select>
              </label>
              <label className="block space-y-2 text-sm font-medium text-slate-700" htmlFor="video-length">{viText("Target length")}
                <select id="video-length" value={videoLength} onChange={(event) => setVideoLength(event.target.value)} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15">
                  <option>{viText("5 seconds")}</option><option>{viText("10 seconds")}</option><option>{viText("15 seconds")}</option><option>{viText("30 seconds")}</option><option>{viText("60 seconds")}</option>
                </select>
              </label>
              <label className="block space-y-2 text-sm font-medium text-slate-700" htmlFor="video-count">{viText("Videos to create")}
                <Input id="video-count" type="number" min={1} step={1} value={videoCount} onChange={(event) => setVideoCount(event.target.value)} onBlur={() => setVideoCount(String(safeVideoCount))} className="h-11 bg-white text-sm font-normal" />
                <span className="block text-xs font-normal text-slate-500">{viText("Enter the number of video concepts to generate.")}</span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-sm text-slate-700">
                <input type="checkbox" checked={assistedCreation} onChange={(event) => setAssistedCreation(event.target.checked)} className="mt-0.5 size-4 accent-emerald-800" />
                <span><span className="block font-semibold text-emerald-950">Nhờ chúng tôi tạo video</span><span className="mt-1 block text-xs leading-5 text-slate-600">Cộng phí hỗ trợ {`$${assistedCreationFeePerVideo.toFixed(2)}`} cho mỗi video.</span></span>
              </label>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="relative aspect-[16/9] bg-slate-100"><Image src={activeJourney.image} alt={viText(activeJourney.short)} fill sizes="(max-width: 768px) 100vw, 40vw" className="object-cover" /><span className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent"/><span className="absolute bottom-3 left-3 right-3 text-sm font-semibold text-white">{viText(activeJourney.feature)}</span></div>
              <div className="space-y-3 p-4">
                <p className="text-xs font-semibold uppercase tracking-[.14em] text-emerald-800">{viText("Campaign brief")}</p>
                <h3 className="font-semibold text-slate-900">{viText(activeJourney.title)}</h3>
                <p className="text-sm leading-5 text-slate-600">{viText(activeJourney.description)}</p>
                <div className="flex flex-wrap gap-2 text-xs text-slate-600"><span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1"><MapPin className="size-3.5"/>{activeJourney.short}</span><span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1"><Clock3 className="size-3.5"/>{viText(videoLength)}</span></div>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5">
                  <div className="flex items-center gap-2 text-emerald-800"><CircleDollarSign className="size-4"/><span className="text-xs font-semibold uppercase tracking-wide">{viText("Reference API cost")}</span></div>
                  <div className="mt-2 space-y-1.5 text-xs text-slate-600"><div className="flex justify-between gap-3"><span>Chi phí API tham khảo ({videoLength}) × {safeVideoCount}</span><span>${(apiCostPerVideo * safeVideoCount).toFixed(2)}</span></div>{assistedCreation && <div className="flex justify-between gap-3"><span>Phí hỗ trợ tạo video × {safeVideoCount}</span><span>${(serviceFeePerVideo * safeVideoCount).toFixed(2)}</span></div>}<div className="flex items-center justify-between gap-3 border-t border-emerald-200 pt-2"><span className="font-semibold text-slate-800">Tổng chi phí tham khảo</span><strong className="text-xl font-semibold text-slate-900">${estimatedCost.toFixed(2)}</strong></div></div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2 border-t border-slate-200/80 pt-4 sm:flex-row sm:justify-end">
            <Button variant="outline" className="h-10" onClick={() => setGeneratorOpen(false)}>{viText("Cancel")}</Button>
            <a href={googleFlowUrl} target="_blank" rel="noopener noreferrer" onClick={() => setGeneratorOpen(false)} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-emerald-800 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-900"><Sparkles className="size-4"/>Tạo ý tưởng video</a>
          </div>
          <p className="mt-3 text-xs leading-5 text-slate-500">{viText("API costs are reference estimates based on the displayed duration rates. This frontend preview adds concept cards; actual billing and playable video rendering require a connected AI video service.")}</p>
        </div>
      </DialogContent>
    </Dialog>
  </main>
}
