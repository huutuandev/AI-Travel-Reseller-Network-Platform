"use client"

import { useEffect, useRef, useState } from "react"
import {
  AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { merchantApi, type ProductVideo, type ProductVideoDelivery, type ProductVideoList } from "@/lib/merchant/api"
import { resellerApi, ResellerApiError } from "@/lib/reseller-api"

const sizeLabel = (bytes: number) => bytes < 1_000_000
  ? `${(bytes / 1_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} KB`
  : `${(bytes / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB`

export function ProductMarketingVideo({ id, merchant = false }: { id: string; merchant?: boolean }) {
  const [data, setData] = useState<ProductVideoList>()
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState("")
  const [playUrl, setPlayUrl] = useState("")
  const [error, setError] = useState("")
  const [status, setStatus] = useState("")
  const [progress, setProgress] = useState<number>()
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const inFlight = useRef(false)
  const video = data?.videos[0]
  const resellerPath = `campaigns/${encodeURIComponent(id)}/videos`

  useEffect(() => {
    let current = true
    const request = merchant ? merchantApi.productVideos(id) : resellerApi<ProductVideoList>(resellerPath)
    void request.then((result) => {
      if (current) setData(result)
    }, (failure: Error) => {
      if (!current) return
      setError(failure instanceof ResellerApiError && failure.status === 403
        ? "Tài nguyên dành cho cộng tác viên có hồ sơ hoạt động và đã được duyệt tham gia chiến dịch."
        : failure.message)
    })
    return () => { current = false }
  }, [id, merchant, resellerPath, loadAttempt])

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function selectFile(next?: File) {
    setError("")
    setStatus("")
    setPreview("")
    setFile(undefined)
    if (!next || !data) return
    if (!next.size || next.size > data.maxBytes || !/\.mp4$/i.test(next.name)
        || (next.type && !["video/mp4", "application/octet-stream"].includes(next.type))) {
      setError(`Chọn video MP4 có dung lượng lớn hơn 0 và tối đa ${sizeLabel(data.maxBytes)}.`)
      if (input.current) input.current.value = ""
      return
    }
    setFile(next)
  }

  async function run(action: () => Promise<void>) {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError("")
    setStatus("")
    try {
      await action()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không thể thực hiện thao tác.")
    } finally {
      setBusy(false)
      setProgress(undefined)
      inFlight.current = false
    }
  }

  function upload() {
    if (!file || !data) return
    void run(async () => {
      setProgress(0)
      const saved = await merchantApi.uploadProductVideo(id, video?.id, file, setProgress)
      setData({ ...data, videos: [saved] })
      setPlayUrl("")
      setFile(undefined)
      setPreview("")
      if (input.current) input.current.value = ""
      setStatus(video ? "Đã thay thế video." : "Đã tải video lên.")
    })
  }

  function remove(current: ProductVideo) {
    if (!data) return
    void run(async () => {
      await merchantApi.deleteProductVideo(id, current.id)
      setData({ ...data, videos: [] })
      setPlayUrl("")
      setConfirmDelete(false)
      setStatus("Đã xóa video khỏi sản phẩm.")
    })
  }

  function access(current: ProductVideo, action: "play" | "download") {
    void run(async () => {
      const { url } = merchant
        ? await merchantApi.playProductVideo(id, current.id)
        : await resellerApi<ProductVideoDelivery>(`${resellerPath}/${current.id}/${action}`)
      if (action === "play") {
        setPlayUrl(url)
      } else {
        const link = document.createElement("a")
        link.href = url
        link.download = current.fileName
        link.referrerPolicy = "no-referrer"
        link.click()
      }
    })
  }

  return <section className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
    <h2 className="font-semibold text-slate-900">{merchant ? "Video quảng bá" : "Tài nguyên Marketing · Video quảng bá"}</h2>
    {!data && !error && <p role="status" className="text-sm text-slate-600">Đang tải thông tin video…</p>}
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {!data && error && <Button variant="outline" type="button" onClick={() => { setError(""); setLoadAttempt(loadAttempt + 1) }}>Thử lại</Button>}
    {status && <p role="status" className="text-sm text-emerald-800">{status}</p>}
    {data && !video && <p className="text-sm text-slate-600">Sản phẩm này chưa có video quảng bá.</p>}
    {video && <div className="space-y-3">
      <p className="break-words text-sm font-medium">{video.fileName}</p>
      <p className="text-xs text-slate-600">{sizeLabel(video.sizeBytes)} · {Math.ceil(video.durationSeconds)} giây</p>
      {(playUrl || video.thumbnailUrl) && <video
        aria-label={video.fileName} className="aspect-video w-full max-w-2xl rounded-lg bg-slate-950"
        src={playUrl || undefined} poster={video.thumbnailUrl ?? undefined}
        controls={Boolean(playUrl)} preload={playUrl ? "metadata" : "none"} playsInline
        onError={() => { setPlayUrl(""); setError("Không thể phát video. Hãy bấm Xem video để lấy liên kết mới.") }}
      />}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={() => access(video, "play")}>Xem video</Button>
        {merchant ? <AlertDialog open={confirmDelete} onOpenChange={(open) => {
          if (!inFlight.current) {
            setConfirmDelete(open)
            if (open) setError("")
          }
        }}>
          <AlertDialogTrigger render={<Button type="button" variant="outline" disabled={busy} />}>Xóa video</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa video quảng bá?</AlertDialogTitle>
              <AlertDialogDescription>Video sẽ được gỡ khỏi sản phẩm và tài nguyên marketing của cộng tác viên.</AlertDialogDescription>
            </AlertDialogHeader>
            {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
            <AlertDialogFooter>
              <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirmDelete(false)}>Hủy</Button>
              <Button type="button" variant="destructive" disabled={busy} onClick={() => remove(video)}>Xác nhận xóa</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog> : <Button type="button" disabled={busy} onClick={() => access(video, "download")}>Tải video</Button>}
      </div>
    </div>}
    {merchant && data && <div className="space-y-2">
      <label className="block space-y-2 text-sm">
        <span>{video ? "Chọn video thay thế" : "Chọn video"}</span>
        <Input ref={input} type="file" accept=".mp4,video/mp4" disabled={busy} onChange={(event) => selectFile(event.target.files?.[0])} />
      </label>
      <p className="text-xs text-slate-600">MP4 (H.264) · tối đa {sizeLabel(data.maxBytes)}</p>
      {file && <p className="break-words text-sm">{file.name} · {sizeLabel(file.size)}</p>}
      {preview && <video aria-label="Xem trước video đã chọn" src={preview} controls playsInline preload="metadata" className="w-full max-w-2xl rounded-lg bg-slate-950" />}
      <Button type="button" disabled={!file || busy} onClick={upload}>{video ? "Thay thế video" : "Tải video lên"}</Button>
      {progress !== undefined && <div role="status" className="space-y-1 text-sm">
        <progress aria-label="Tiến độ gửi video" value={progress} max={100} className="w-full" />
        <p>{progress < 100 ? `Đang gửi video · ${progress}%` : "Đã gửi tệp. Đang kiểm tra và lưu video…"}</p>
      </div>}
    </div>}
  </section>
}
