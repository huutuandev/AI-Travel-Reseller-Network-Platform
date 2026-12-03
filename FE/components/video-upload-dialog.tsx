"use client"

import { useEffect, useRef, useState, type DragEvent } from "react"
import { CloudUpload, Film, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import type { MerchantVideoLibrary } from "@/lib/merchant/api"

export function isValidVideoFile(file: File, maxBytes: number) {
  return /\.mp4$/i.test(file.name) && file.size > 0 && file.size <= maxBytes &&
    (!file.type || ["video/mp4", "application/octet-stream"].includes(file.type))
}

function VideoPreview({ file }: { file: File }) {
  const player = useRef<HTMLVideoElement>(null)
  const [metadata, setMetadata] = useState<{ file: File; seconds: number }>()

  useEffect(() => {
    const video = player.current
    if (!video) return
    const url = URL.createObjectURL(file)
    video.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  const size = file.size >= 1_000_000 ? file.size / 1_000_000 : file.size / 1_000
  const seconds = metadata?.file === file ? metadata.seconds : undefined
  return <div className="min-w-0 space-y-3">
    <div className="flex min-w-0 items-start gap-3">
      <Film aria-hidden className="mt-0.5 size-5 shrink-0 text-emerald-700" />
      <div className="min-w-0">
        <p className="break-all text-sm font-semibold text-slate-900">{file.name}</p>
        <p className="mt-1 text-xs text-slate-600">
          {size.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} {file.size >= 1_000_000 ? "MB" : "KB"}
          {seconds !== undefined && <> · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</>}
        </p>
      </div>
    </div>
    <div className="aspect-video w-full rounded-lg bg-slate-950">
      <video ref={player} className="size-full rounded-lg object-contain" controls playsInline preload="metadata"
        aria-label="Xem trước video đã chọn" onLoadedMetadata={(event) => {
          const duration = event.currentTarget.duration
          if (Number.isFinite(duration)) setMetadata({ file, seconds: Math.round(duration) })
        }} />
    </div>
  </div>
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  library: MerchantVideoLibrary | undefined
  productId: string
  onProductChange: (id: string) => void
  file: File | undefined
  onFileChange: (file: File | undefined) => void
  onUpload: () => void
  busy: boolean
  progress?: number
  error: string
}

export function VideoUploadDialog({
  open, onOpenChange, library, productId, onProductChange, file, onFileChange,
  onUpload, busy, progress, error,
}: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const product = library?.products.find((entry) => entry.productId === productId)
  const canUpload = Boolean(product && !product.video && file && library && isValidVideoFile(file, library.maxBytes))
  const limit = library ? (library.maxBytes / 1_000_000).toLocaleString("vi-VN") : "—"

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    const selected = event.dataTransfer.files[0]
    if (!busy && selected) onFileChange(selected)
  }

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent showCloseButton={false} className="grid-cols-1 min-w-0 max-h-[calc(100dvh-2rem)] sm:max-w-[560px] overflow-y-auto overscroll-contain gap-5 rounded-2xl p-5 sm:p-6">
      <header className="flex min-w-0 items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800">
          <CloudUpload aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <DialogTitle className="text-lg font-semibold leading-snug">Tải video lên</DialogTitle>
          <DialogDescription className="break-words">Bổ sung tài nguyên marketing cho Reseller</DialogDescription>
        </div>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Đóng" disabled={busy} onClick={() => onOpenChange(false)}>
          <X aria-hidden />
        </Button>
      </header>

      <div className="min-w-0 space-y-2">
        <label htmlFor="upload-video-product" className="text-sm font-medium text-slate-900">Sản phẩm liên kết</label>
        <select id="upload-video-product" className="block h-11 w-full min-w-0 max-w-full truncate rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-emerald-600 focus-visible:ring-2 focus-visible:ring-emerald-600/25 disabled:opacity-60"
          value={productId} disabled={busy} aria-describedby="upload-video-product-help" onChange={(event) => onProductChange(event.target.value)}>
          <option value="">Chọn sản phẩm</option>
          {library?.products.map((entry) => <option key={entry.productId} value={entry.productId} disabled={!!entry.video}>
            {entry.productTitle}{entry.video ? " (đã có video)" : ""}
          </option>)}
        </select>
        <p id="upload-video-product-help" className="break-words text-xs leading-relaxed text-slate-600">
          Reseller đã được duyệt tham gia chiến dịch liên kết với sản phẩm có thể xem và tải video.
        </p>
      </div>

      <input ref={input} type="file" className="sr-only" tabIndex={-1} aria-label="Tệp MP4" accept=".mp4,video/mp4" disabled={busy}
        onChange={(event) => {
          const selected = event.currentTarget.files?.[0]
          if (selected) onFileChange(selected)
          event.currentTarget.value = ""
        }} />
      <div className={`min-w-0 rounded-xl border border-dashed p-4 transition-colors ${dragging ? "border-emerald-600 bg-emerald-50" : "border-slate-300 bg-slate-50/70"}`}
        onDragOver={(event) => {
          event.preventDefault()
          event.dataTransfer.dropEffect = busy ? "none" : "copy"
          if (!busy) setDragging(true)
        }}
        onDragLeave={(event) => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false)
        }}
        onDrop={drop}>
        {file ? <div className="min-w-0 space-y-3">
          <VideoPreview file={file} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>Đổi tệp</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => onFileChange(undefined)}>Bỏ chọn</Button>
          </div>
        </div> : <div className="flex min-w-0 flex-col items-center gap-2 py-2 text-center">
          <CloudUpload aria-hidden className="size-7 text-emerald-700" />
          <p className="font-medium text-slate-900">Kéo và thả video vào đây</p>
          <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>Chọn video</Button>
          <p className="text-xs text-slate-600">MP4 H.264 · tối đa {limit} MB</p>
        </div>}
      </div>

      {error && <p role="alert" className="min-w-0 rounded-lg bg-rose-50 px-3 py-2 text-sm break-words text-rose-800">{error}</p>}
      {progress !== undefined && <div role="status" className="min-w-0 space-y-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
        <div className="flex flex-wrap justify-between gap-x-2">
          <span>{progress < 100 ? "Đang tải video lên…" : "Đang xử lý và lưu video…"}</span>
          <span className="tabular-nums">{progress}%</span>
        </div>
        <progress aria-label="Tiến độ tải video" className="block h-2 w-full accent-emerald-700" max={100} value={progress} />
      </div>}

      <footer className="flex min-w-0 flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={() => onOpenChange(false)}>Hủy bỏ</Button>
        <Button type="button" className="h-10 gap-2 bg-emerald-800 text-white hover:bg-emerald-900" disabled={busy || !canUpload} onClick={onUpload}>
          <Upload aria-hidden className="size-4" />Tải video lên
        </Button>
      </footer>
    </DialogContent>
  </Dialog>
}
