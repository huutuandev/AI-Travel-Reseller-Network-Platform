"use client"

import { viText } from "@/lib/ui-text"
import { useCallback, useEffect, useState } from "react"
import { LoaderCircle, RefreshCw, Save } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { merchantApi, type MerchantBranding, type MerchantProfile } from "@/lib/merchant/api"

export function MerchantSettingsPage() {
  const [profile, setProfile] = useState<MerchantProfile | null>(null)
  const [branding, setBranding] = useState<MerchantBranding | null>(null)
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingBranding, setSavingBranding] = useState(false)
  const [error, setError] = useState("")
  const [profileMessage, setProfileMessage] = useState("")
  const [brandingMessage, setBrandingMessage] = useState("")

  const load = useCallback(async () => {
    try {
      const [nextProfile, nextBranding] = await Promise.all([merchantApi.profile(), merchantApi.branding()])
      setProfile(nextProfile); setBranding(nextBranding)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load merchant settings.") }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void Promise.resolve().then(load) }, [load])

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!profile) return
    const data = new FormData(event.currentTarget)
    setSavingProfile(true); setError(""); setProfileMessage("")
    try {
      const updated = await merchantApi.updateProfile({
        businessName: String(data.get("businessName") ?? "").trim(),
        description: String(data.get("description") ?? "").trim(),
        contactEmail: String(data.get("contactEmail") ?? "").trim(),
        phone: String(data.get("phone") ?? "").trim(),
        address: String(data.get("address") ?? "").trim(),
        customDomain: String(data.get("customDomain") ?? "").trim(),
        ownerFullName: String(data.get("ownerFullName") ?? "").trim(),
        ownerPhone: String(data.get("ownerPhone") ?? "").trim(),
      })
      setProfile(updated); setProfileMessage("Đã lưu thông tin doanh nghiệp.")
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save business profile.") }
    finally { setSavingProfile(false) }
  }

  async function saveBranding(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!branding) return
    const data = new FormData(event.currentTarget)
    setSavingBranding(true); setError(""); setBrandingMessage("")
    try {
      const updated = await merchantApi.updateBranding({
        logoUrl: String(data.get("logoUrl") ?? "").trim(),
        faviconUrl: String(data.get("faviconUrl") ?? "").trim(),
        primaryColor: String(data.get("primaryColor") ?? "").trim(),
        secondaryColor: String(data.get("secondaryColor") ?? "").trim(),
        customCss: String(data.get("customCss") ?? ""),
        footerText: String(data.get("footerText") ?? "").trim(),
      })
      setBranding(updated); setBrandingMessage("Đã lưu cài đặt thương hiệu.")
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save brand settings.") }
    finally { setSavingBranding(false) }
  }

  const field = (id: string, label: string, value: string | null | undefined, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <div className="space-y-2"><Label htmlFor={id}>{viText(label)}</Label><Input id={id} name={id} defaultValue={value ?? ""} {...props}/></div>
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">{viText("Merchant workspace")}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{viText("Business & brand settings")}</h1><p className="mt-1 text-sm text-slate-500">{viText("Manage your company profile and the storefront identity connected to it.")}</p></div><Button variant="outline" onClick={() => { setLoading(true); setError(""); void load() }} disabled={loading}><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`}/>{viText("Refresh")}</Button></div>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{viText(error)}</div>}
    {loading && !profile && <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-500"><LoaderCircle className="size-4 animate-spin"/>{viText("Loading merchant profile…")}</div>}
    {!loading && !profile && <Card><CardHeader><CardTitle>{viText("Merchant account unavailable")}</CardTitle><CardDescription>{viText("Sign in using an account with the Merchant role to load these settings.")}</CardDescription></CardHeader></Card>}
    {profile && <>
      <Card className="border-slate-200/80 shadow-sm"><CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3"><div><CardTitle>{viText("Business profile")}</CardTitle><CardDescription>{viText("Business and account information from your Merchant profile.")}</CardDescription></div><Badge className={profile.status === "ACTIVE" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}>{viText(profile.status)}</Badge></CardHeader><CardContent><form key={`profile-${profile.updatedAt ?? profile.version}`} className="space-y-5" onSubmit={(event) => void saveProfile(event)}><div className="grid gap-4 sm:grid-cols-2">{field("businessName", "Business name", profile.businessName, { required: true, maxLength: 255 })}{field("contactEmail", "Contact email", profile.contactEmail || profile.ownerEmail, { type: "email", required: true, maxLength: 255 })}{field("ownerFullName", "Account owner", profile.ownerFullName, { maxLength: 255 })}{field("ownerPhone", "Owner phone", profile.ownerPhone, { type: "tel", maxLength: 50 })}{field("phone", "Business phone", profile.phone, { type: "tel", maxLength: 50 })}{field("customDomain", "Official website domain", profile.customDomain, { placeholder: "yourbusiness.com", maxLength: 255 })}{field("address", "Business address", profile.address, { maxLength: 1000 })}{field("subdomain", "Workspace subdomain", profile.subdomain, { disabled: true })}</div><div className="space-y-2"><Label htmlFor="description">{viText("Business description")}</Label><textarea id="description" name="description" rows={4} maxLength={2000} defaultValue={profile.description ?? ""} className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"/></div><div className="flex flex-wrap items-center gap-3"><Button disabled={savingProfile} className="bg-teal-800 hover:bg-teal-900"><Save className="size-4"/>{savingProfile ? "Đang lưu…" : viText("Save business profile")}</Button>{profileMessage && <p role="status" className="text-sm text-emerald-800">{viText(profileMessage)}</p>}</div></form></CardContent></Card>

      {branding && <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Storefront branding")}</CardTitle><CardDescription>{viText("Visual identity applied to the merchant workspace and storefront.")}</CardDescription></CardHeader><CardContent><form key={`branding-${branding.updatedAt ?? branding.id ?? profile.version}`} className="space-y-5" onSubmit={(event) => void saveBranding(event)}><div className="grid gap-4 sm:grid-cols-2">{field("logoUrl", "Logo URL", branding.logoUrl, { type: "url", maxLength: 2000 })}{field("faviconUrl", "Favicon URL", branding.faviconUrl, { type: "url", maxLength: 2000 })}<div className="space-y-2"><Label htmlFor="primaryColor">{viText("Primary color")}</Label><div className="flex gap-2"><Input id="primaryColor" name="primaryColor" defaultValue={branding.primaryColor ?? "#0B7F7B"} pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"/><input aria-label={viText("Choose primary color")} type="color" defaultValue={branding.primaryColor ?? "#0B7F7B"} className="size-10 rounded-md border border-input bg-white p-1" onChange={(event) => { const input = document.getElementById("primaryColor") as HTMLInputElement | null; if (input) input.value = event.target.value }}/></div></div><div className="space-y-2"><Label htmlFor="secondaryColor">{viText("Secondary color")}</Label><div className="flex gap-2"><Input id="secondaryColor" name="secondaryColor" defaultValue={branding.secondaryColor ?? "#F4B63F"} pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"/><input aria-label={viText("Choose secondary color")} type="color" defaultValue={branding.secondaryColor ?? "#F4B63F"} className="size-10 rounded-md border border-input bg-white p-1" onChange={(event) => { const input = document.getElementById("secondaryColor") as HTMLInputElement | null; if (input) input.value = event.target.value }}/></div></div></div><div className="space-y-2"><Label htmlFor="customCss">{viText("Custom CSS")}</Label><textarea id="customCss" name="customCss" rows={5} maxLength={10000} defaultValue={branding.customCss ?? ""} className="flex w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" placeholder={viText("/* Optional storefront styling */")}/></div>{field("footerText", "Storefront footer text", branding.footerText, { maxLength: 1000 })}<div className="flex flex-wrap items-center gap-3"><Button disabled={savingBranding} className="bg-teal-800 hover:bg-teal-900"><Save className="size-4"/>{savingBranding ? "Đang lưu…" : viText("Save branding")}</Button>{brandingMessage && <p role="status" className="text-sm text-emerald-800">{viText(brandingMessage)}</p>}</div></form></CardContent></Card>}
    </>}
  </div>
}
