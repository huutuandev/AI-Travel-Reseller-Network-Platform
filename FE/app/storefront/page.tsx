"use client"

import { viText } from "@/lib/ui-text"
import Image from "next/image"
import Link from "next/link"
import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { CalendarDays, MapPin, Sparkles } from "lucide-react"
import { StoreFooter, StoreNav } from "@/components/storefront/store-chrome"
import { TravelProductCard } from "@/components/storefront/travel-product-card"
import { storefrontJourneys as journeys } from "@/lib/storefront-data"

export default function StorefrontHome() {
  return <Suspense fallback={<main className="storefront-loading">{viText("Opening the collection…")}</main>}><StorefrontHomeContent /></Suspense>
}

function StorefrontHomeContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [slide, setSlide] = useState(0)
  const [category, setCategory] = useState("all")
  const [destination, setDestination] = useState("all")
  const [duration, setDuration] = useState("all")
  const [budget, setBudget] = useState("all")
  useEffect(() => {
    const targetId = decodeURIComponent(window.location.hash.slice(1))
    if (!targetId) return
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setInterval(() => {
      setSlide((current) => (current + 1) % journeys.length)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [slide])
  const query = (searchParams.get("search") ?? "").trim().toLowerCase()
  const featured = journeys[slide]
  const visibleJourneys = journeys.filter((journey) => {
    const matchesSearch = !query || `${journey.title} ${journey.short} ${journey.type}`.toLowerCase().includes(query)
    const matchesCategory = category === "all" || (category === "coast" ? /sea|island/i.test(journey.type) : /culture|boutique/i.test(journey.type))
    const matchesDestination = destination === "all" || journey.key === destination
    const matchesDuration = duration === "all" || (duration === "weekend" ? journey.key === "halong" : journey.key !== "halong")
    const matchesBudget = budget === "all" || (budget === "under-350" ? journey.price < 350 : journey.price >= 350)
    return matchesSearch && matchesCategory && matchesDestination && matchesDuration && matchesBudget
  })
  const moveSlide = (direction: number) => setSlide((current) => (current + direction + journeys.length) % journeys.length)

  return <div className="store-home">
    <StoreNav current="Home" />
    <main>
      <section className="home-hero" aria-label={viText("Discover Vietnam")}>
        <Image key={featured.key} className={`home-hero-image destination-photo destination-photo-${featured.key}`} src={featured.image} alt={`${featured.short}, Vietnam`} fill priority sizes="100vw" />
        <div className="home-hero-overlay" />
        <div className="home-hero-content">
          <span className="home-eyebrow"><i /> LANTERN &amp; TIDE · VIETNAM</span>
          <h1>{viText("Find your kind")}<br />{viText("of")} <em>{viText("somewhere.")}</em></h1>
          <p>{viText("Remarkable places, thoughtful local stays, and journeys made to feel like your own.")}</p>
          <div className="home-hero-controls">
            <button type="button" onClick={() => moveSlide(-1)} aria-label={viText("Previous destination")}>←</button>
            <div>{journeys.map((journey, index) => <button key={journey.key} type="button" onClick={() => setSlide(index)} className={slide === index ? "is-active" : ""} aria-label={`Show ${journey.short}`} aria-current={slide === index ? "true" : undefined} />)}</div>
            <button type="button" onClick={() => moveSlide(1)} aria-label={viText("Next destination")}>→</button>
            <span>{String(slide + 1).padStart(2, "0")} <i>/</i> {String(journeys.length).padStart(2, "0")}</span>
          </div>
        </div>
        <Link className="home-feature-link" href={`/storefront/product-detail?product=${featured.key}`}>
          <span>{viText("FEATURED JOURNEY")}</span><strong>{featured.feature}</strong><small>{featured.duration} · From <b>${featured.price.toLocaleString("en-US")}</b> {viText("/ guest")}</small><i aria-hidden="true">↗</i>
        </Link>
        <div className="home-search">
          <label><MapPin /><span>{viText("DESTINATION")}<select value={destination} onChange={(event) => setDestination(event.target.value)}><option value="all">{viText("Anywhere in Vietnam")}</option>{journeys.map((journey) => <option key={journey.key} value={journey.key}>{journey.short}</option>)}</select></span></label>
          <label><Sparkles /><span>{viText("TRIP TYPE")}<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">{viText("Any experience")}</option><option value="coast">Coast &amp; islands</option><option value="culture">Culture &amp; stays</option></select></span></label>
          <label><CalendarDays /><span>{viText("DURATION")}<select value={duration} onChange={(event) => setDuration(event.target.value)}><option value="all">{viText("Any duration")}</option><option value="weekend">{viText("A weekend")}</option><option value="long">{viText("3+ nights")}</option></select></span></label>
          <label><span className="home-currency">$</span><span>{viText("YOUR BUDGET")}<select value={budget} onChange={(event) => setBudget(event.target.value)}><option value="all">{viText("Any budget")}</option><option value="under-350">{viText("Under $350")}</option><option value="over-350">{viText("$350 and above")}</option></select></span></label>
        </div>
      </section>

      <section className="home-destinations" id="destinations"><span className="home-anchor-alias" id="journeys" />
        <div className="home-section-heading"><div><span className="home-section-kicker">{viText("A FEW PLACES TO BEGIN")}</span><h2>{viText("Popular destinations")}</h2><p>{viText("Small, considered journeys across Vietnam.")}</p></div></div>
        {query && <p className="home-search-result">Showing journeys matching “{searchParams.get("search") ?? ""}”</p>}
        <div className="home-destination-grid">{visibleJourneys.map((journey) => <TravelProductCard key={journey.key} journey={journey} />)}</div>
        {visibleJourneys.length === 0 && <div className="home-no-results"><span>{viText("No journeys match these filters yet.")}</span><button type="button" onClick={() => { setCategory("all"); setDestination("all"); setDuration("all"); setBudget("all"); router.push("/storefront") }}>{viText("Clear filters")}</button></div>}
        <p className="home-sample-note">{viText("Illustrative sample journeys and prices. Availability and final details are confirmed by the travel partner.")}</p>
      </section>

      <section className="home-why" id="why-lantern"><span className="home-anchor-alias" id="approach" /><span className="home-section-kicker">THE LANTERN &amp; TIDE DIFFERENCE</span><h2>{viText("Travel well.")}<br /><em>{viText("Feel more.")}</em></h2><div className="home-why-items"><article><span>01</span><div><h3>{viText("Chosen with care")}</h3><p>{viText("A focused collection of stays and experiences, curated around place and character.")}</p></div></article><article><span>02</span><div><h3>{viText("Rooted in Vietnam")}</h3><p>{viText("Local knowledge shapes the small details that make a trip feel personal.")}</p></div></article><article><span>03</span><div><h3>{viText("Room to make it yours")}</h3><p>{viText("Start with a thoughtful plan, then leave space for the moments you discover.")}</p></div></article></div></section>
    </main>
    <StoreFooter />
  </div>
}
