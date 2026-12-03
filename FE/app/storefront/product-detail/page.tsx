"use client"

import { viText } from "@/lib/ui-text"
import Link from "next/link"
import Image from "next/image"
import { Suspense, useState } from "react"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, MapPin, Tag } from "lucide-react"
import { StoreFooter, StoreNav } from "@/components/storefront/store-chrome"
import { getJourney } from "@/lib/storefront-data"

export default function ProductDetailPage() {
  return <Suspense fallback={<main className="product-detail">{viText("Loading journey…")}</main>}><ProductDetailContent /></Suspense>
}

function ProductDetailContent() {
  const searchParams = useSearchParams()
  const item = getJourney(searchParams.get("product"))
  const trackingCode = searchParams.get("trackingCode")
  const visitId = searchParams.get("visitId")
  const checkout = `/storefront/checkout?product=${item.key}${trackingCode && visitId ? `&trackingCode=${encodeURIComponent(trackingCode)}&visitId=${encodeURIComponent(visitId)}` : ""}`
  const galleryImages = [
    { src: item.image, alt: `${item.short}, Vietnam`, region: item.region, short: item.short, caption: "COVER PHOTO", key: item.key },
    ...(item.key === "halong"
      ? [
          { src: "/images/halong-gallery-01.jpg", alt: "Aerial view of Ha Long Bay and its islands", region: item.region, short: item.short, caption: "AERIAL BAY", key: item.key },
          { src: "/images/halong-gallery-02.jpg", alt: "Limestone cliffs along Ha Long Bay", region: item.region, short: item.short, caption: "LIMESTONE CLIFFS", key: item.key },
          { src: "/images/halong-gallery-03.jpg", alt: "Cruise boat among the islands of Ha Long Bay", region: item.region, short: item.short, caption: "CRUISE THE BAY", key: item.key },
          { src: "/images/halong-gallery-04.jpg", alt: "Cruise boats on the emerald water of Ha Long Bay", region: item.region, short: item.short, caption: "EMERALD WATER", key: item.key },
        ]
      : item.key === "hoian"
        ? [
            { src: "/images/hoian-gallery-01.jpg", alt: "Colorful lanterns along Hoi An riverside", region: item.region, short: item.short, caption: "RIVERSIDE LANTERNS", key: item.key },
            { src: "/images/hoian-gallery-02.jpg", alt: "Lantern boats on the Hoi An river", region: item.region, short: item.short, caption: "LANTERN BOATS", key: item.key },
            { src: "/images/hoian-gallery-03.jpg", alt: "Hoi An and Thu Bon River at sunset", region: item.region, short: item.short, caption: "THU BON AT DUSK", key: item.key },
            { src: "/images/hoian-gallery-04.jpg", alt: "Lantern-lit streets in Hoi An ancient town", region: item.region, short: item.short, caption: "ANCIENT TOWN", key: item.key },
          ]
        : [
            { src: "/images/phuquoc-gallery-01.jpg", alt: "Sunset over the sea at Phu Quoc", region: item.region, short: item.short, caption: "ISLAND SUNSET", key: item.key },
            { src: "/images/phuquoc-gallery-02.jpg", alt: "Golden sunset over Phu Quoc sea", region: item.region, short: item.short, caption: "GOLDEN HOUR", key: item.key },
            { src: "/images/phuquoc-gallery-03.jpg", alt: "Waves on a Phu Quoc beach at sunset", region: item.region, short: item.short, caption: "TROPICAL SHORE", key: item.key },
            { src: "/images/phuquoc-gallery-04.jpg", alt: "Coastal village and shoreline on Phu Quoc", region: item.region, short: item.short, caption: "ISLAND LIFE", key: item.key },
          ]),
  ]
  const [galleryState, setGalleryState] = useState({ productKey: item.key, activeImageIndex: 0, galleryOffset: 0 })
  const activeImageIndex = galleryState.productKey === item.key ? galleryState.activeImageIndex : 0
  const galleryOffset = galleryState.productKey === item.key ? galleryState.galleryOffset : 0
  const setActiveImageIndex = (index: number) => setGalleryState((current) => ({
    productKey: item.key,
    activeImageIndex: index,
    galleryOffset: current.productKey === item.key ? current.galleryOffset : 0,
  }))
  const setGalleryOffset = (offset: number) => setGalleryState((current) => ({
    productKey: item.key,
    activeImageIndex: current.productKey === item.key ? current.activeImageIndex : 0,
    galleryOffset: offset,
  }))
  const activeImage = galleryImages[activeImageIndex] ?? galleryImages[0]
  const visibleGalleryImages = Array.from({ length: 4 }, (_, index) => (galleryOffset + index) % galleryImages.length)

  return <div className="store-detail-page">
    <StoreNav current="Tours" />
    <main className="product-detail">
      <Link className="detail-back-link" href="/storefront#destinations"><ArrowLeft aria-hidden="true" /> {viText("Back to journeys")}</Link>
      <header className="detail-page-heading">
        <div><span className="detail-location">{item.location}</span><h1>{item.title}</h1><p>{item.description}</p></div>
        <span className="detail-number">{viText("JOURNEY")} <b>{item.number}</b></span>
      </header>
      <div className="detail-meta-row"><span><Clock3 />{item.nights.toLowerCase()}</span><span><MapPin />{item.short}, Vietnam</span><span><Tag />{item.type.toLowerCase()}</span></div>

      <section className="detail-purchase-grid" aria-label={viText("Journey overview and booking")}>
        <div className="detail-gallery" aria-label={`${item.short} destination gallery`}>
          <div className="detail-gallery-main"><Image key={activeImage.src} className={`destination-photo destination-photo-${activeImage.key}`} src={activeImage.src} alt={activeImage.alt} fill priority sizes="(max-width: 700px) 100vw, 44vw" /><span className="gallery-location"><MapPin aria-hidden="true" />{activeImage.region}</span><div className="visual-caption"><span className="visual-pin">{viText("LT")}</span><span>A JOURNEY THROUGH {activeImage.short.toUpperCase()}</span></div></div>
          <div className="detail-gallery-aside"><div className="gallery-picker-heading"><span>{viText("JOURNEY GALLERY")} <small>{String(activeImageIndex + 1).padStart(2, "0")} / {String(galleryImages.length).padStart(2, "0")}</small></span><div><button type="button" aria-label={viText("Previous gallery image")} onClick={() => { const nextIndex = (activeImageIndex - 1 + galleryImages.length) % galleryImages.length; setActiveImageIndex(nextIndex); setGalleryOffset(nextIndex) }}><ChevronLeft aria-hidden="true" /></button><button type="button" aria-label={viText("Next gallery image")} onClick={() => { const nextIndex = (activeImageIndex + 1) % galleryImages.length; setActiveImageIndex(nextIndex); setGalleryOffset(nextIndex) }}><ChevronRight aria-hidden="true" /></button></div></div><div className="detail-gallery-thumbnails">{visibleGalleryImages.map((imageIndex) => { const image = galleryImages[imageIndex]; return <button type="button" key={`${image.src}-${imageIndex}`} className={`detail-gallery-thumb ${activeImageIndex === imageIndex ? "is-active" : ""}`} aria-label={`View ${image.caption} photo of ${image.short}`} aria-pressed={activeImageIndex === imageIndex} onClick={() => setActiveImageIndex(imageIndex)}><Image src={image.src} alt="" fill sizes="(max-width: 700px) 24vw, 10vw" /><span>{image.caption}</span></button> })}</div></div>
        </div>

        <aside className="detail-booking-card">
          <span className="detail-booking-kicker">A LANTERN &amp; TIDE JOURNEY</span>
          <h2>{item.product}</h2>
          <div className="detail-booking-location"><MapPin />{item.short}, Vietnam</div>
          <div className="detail-rate"><span>{viText("From")}</span><strong>${item.price.toLocaleString("en-US")}</strong><small>{viText("/ guest")}</small></div>
          <span className="detail-rate-note">{viText("Illustrative sample rate")}</span>
          <Link className="detail-book-button" href={checkout}>{viText("Plan this journey")} <ArrowUpRight /></Link>
          <div className="detail-booking-foot"><CalendarDays /><span>{viText("Choose your preferred date and party size in the next step.")}</span></div>
          <p>{viText("Availability and final arrangements are confirmed by the travel partner.")}</p>
        </aside>
      </section>

      <nav className="detail-tabs" aria-label={viText("Journey details")}><a className="is-current" href="#overview">{viText("Overview")}</a></nav>

      <section className="detail-overview-section" id="overview"><div className="detail-section-heading"><span className="overline">{viText("A THOUGHTFUL WAY TO EXPLORE")}</span><h2>Make the most of {item.short}.</h2><p>{item.description} The pace is yours, with local insight to help you get closer to the character of the place.</p></div><div className="detail-overview-facts"><article><span><MapPin /></span><div><small>{viText("DESTINATION")}</small><strong>{item.short}, Vietnam</strong></div></article><article><span><Clock3 /></span><div><small>PACE &amp; DURATION</small><strong>{item.duration}</strong></div></article><article><span><Tag /></span><div><small>{viText("JOURNEY STYLE")}</small><strong>{item.type.toLowerCase()}</strong></div></article><article><span><Check /></span><div><small>{viText("THE FEELING")}</small><strong>{item.feeling}</strong></div></article></div></section>

      <section className="detail-included-section" id="included"><div><span className="overline">{viText("THE GOOD DETAILS")}</span><h2>{viText("Considered from the start.")}</h2></div><ul><li><Check />{viText("A locally hosted experience")}</li><li><Check />{viText("Thoughtfully selected stays")}</li><li><Check />{viText("A flexible pace with room to make it your own")}</li></ul></section>

      <section className="detail-itinerary-section" id="tour-details"><div className="detail-section-heading"><span className="overline">{viText("A FEEL FOR THE JOURNEY")}</span><h2>{viText("Let the days unfold.")}</h2><p>{viText("A sample rhythm to help you imagine the trip. Your travel partner can confirm the final itinerary with you.")}</p></div><div className="detail-itinerary-list"><article><span>01</span><div><h3>{viText("Arrive and settle in")}</h3><p>{viText("Meet your local host, get comfortable, and enjoy an easy first evening.")}</p></div></article><article><span>02</span><div><h3>{viText("Find the local rhythm")}</h3><p>{viText("Explore the character of the place, with time for food, people, and the moments in between.")}</p></div></article><article><span>03</span><div><h3>{viText("Take the day as it comes")}</h3><p>{viText("Leave space for a slower morning and decide what you would like to discover next.")}</p></div></article></div></section>
      <section className="detail-end-cta"><div><span className="overline">{viText("READY WHEN YOU ARE")}</span><h2>Let&apos;s plan {item.short}.</h2></div><Link className="detail-book-button" href={checkout}>{viText("Continue to booking")} <ArrowUpRight /></Link></section>
    </main>
    <StoreFooter />
  </div>
}
