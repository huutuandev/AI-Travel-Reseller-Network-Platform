"use client"

import { viText } from "@/lib/ui-text"
import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Compass, LoaderCircle, MailCheck, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { merchantApi, saveMerchantAuth, type MerchantRegistrationDraft } from "@/lib/merchant/api"

const emptyDraft: MerchantRegistrationDraft = { fullName: "", businessName: "", email: "" }

export default function SignupPage() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [draft, setDraft] = useState(emptyDraft)
  const [onboardingToken, setOnboardingToken] = useState("")
  const [otp, setOtp] = useState("")
  const [subdomain, setSubdomain] = useState("")
  const [subdomainMessage, setSubdomainMessage] = useState("")
  const [subdomainAvailable, setSubdomainAvailable] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  function updateDraft(field: keyof MerchantRegistrationDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }))
    setError("")
  }

  async function submitRegistration(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("")
    try {
      const normalizedDraft = { fullName: draft.fullName.trim(), businessName: draft.businessName.trim(), email: draft.email.trim() }
      await merchantApi.register(normalizedDraft)
      setDraft(normalizedDraft); setStep(2)
      setNotice("Mã xác minh đã được gửi đến email công việc của bạn.")
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể bắt đầu đăng ký Merchant.") }
    finally { setBusy(false) }
  }

  async function verifyEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("")
    try {
      const result = await merchantApi.verifyOtp(draft.email, otp.trim())
      setOnboardingToken(result.onboardingToken); setSubdomain(result.suggestedSubdomain)
      setSubdomainAvailable(null); setSubdomainMessage(""); setStep(3)

      setNotice("Email đã xác minh. Tiếp tục tạo mật khẩu và workspace doanh nghiệp.")
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Mã xác minh không hợp lệ hoặc đã hết hạn.") }
    finally { setBusy(false) }
  }

  async function resendOtp() {
    setBusy(true); setError(""); setNotice("")
    try { await merchantApi.resendOtp(draft.email); setNotice("Đã gửi lại mã xác minh. Hãy kiểm tra email của bạn.") }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể gửi lại mã xác minh.") }
    finally { setBusy(false) }
  }

  async function checkSubdomain(showBusy = true) {
    const value = subdomain.trim().toLowerCase()
    if (!value) { setSubdomainAvailable(false); setSubdomainMessage("Vui lòng nhập subdomain."); return false }
    if (showBusy) setBusy(true)
    setError(""); setSubdomainMessage("")
    try {
      const result = await merchantApi.checkSubdomain(value)
      setSubdomain(result.subdomain); setSubdomainAvailable(result.available); setSubdomainMessage(result.message)
      return result.available
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Không thể kiểm tra subdomain."
      setSubdomainAvailable(false); setSubdomainMessage(message); setError(message)
      return false
    } finally { if (showBusy) setBusy(false) }
  }

  async function completeRegistration(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("")
    const form = new FormData(event.currentTarget)
    const password = String(form.get("password") ?? "")
    const confirmPassword = String(form.get("confirmPassword") ?? "")
    if (password !== confirmPassword) { setError("Mật khẩu xác nhận chưa khớp."); return }
    if (!onboardingToken) { setError("Phiên đăng ký đã hết hạn. Hãy bắt đầu đăng ký lại."); return }
    setBusy(true)
    try {
      const available = await checkSubdomain(false)
      if (!available) return
      const result = await merchantApi.complete({
        onboardingToken, password, businessName: draft.businessName.trim(), subdomain: subdomain.trim().toLowerCase(),
        customDomain: String(form.get("customDomain") ?? "").trim(),
        contactEmail: String(form.get("contactEmail") ?? "").trim(),
        phone: String(form.get("phone") ?? "").trim(),
        address: String(form.get("address") ?? "").trim(),
        description: String(form.get("description") ?? "").trim(),
      })
      saveMerchantAuth(result.auth, result.merchant.ownerFullName || result.merchant.businessName)
      router.push("/dashboard")
      router.refresh()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể hoàn tất đăng ký.") }
    finally { setBusy(false) }
  }

  const steps = [{ id: 1, title: "Thông tin" }, { id: 2, title: "Xác minh email" }, { id: 3, title: "Tạo workspace" }]
  return <main className="min-h-screen bg-[radial-gradient(ellipse_at_top_left,_#e8f4ed,_transparent_42%),linear-gradient(145deg,#fbfcfa,#f2f7f4)] px-4 py-6 sm:px-8 sm:py-9">
    <div className="mx-auto flex w-full max-w-6xl items-center justify-between"><Link href="/" className="flex items-center gap-2.5 font-semibold text-slate-900"><span className="grid size-10 place-items-center rounded-xl bg-teal-800 text-white shadow-sm"><Compass className="size-5"/></span>{viText("Wayfarer Network")}</Link><Link href="/login" className="text-sm font-medium text-slate-600 hover:text-teal-800">{viText("Already have an account?")} <span className="text-teal-800">{viText("Sign in")}</span></Link></div>
    <div className="mx-auto grid max-w-6xl gap-8 py-8 lg:grid-cols-[0.8fr_1.2fr] lg:py-14">
      <aside className="flex flex-col justify-center lg:pr-6"><p className="text-xs font-bold uppercase tracking-[.18em] text-teal-800">{viText("For travel businesses")}</p><h1 className="mt-4 max-w-lg text-4xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-5xl">{viText("Create your Merchant workspace.")}</h1><p className="mt-5 max-w-lg text-base leading-7 text-slate-600">{viText("Verify your work email, choose the address for your workspace, and start managing travel campaigns under your own business.")}</p><div className="mt-8 space-y-4">{["Your business profile and workspace", "A branded storefront identity", "Campaign tools for your reseller network"].map((item) => <div key={item} className="flex items-center gap-3 text-sm text-slate-700"><span className="grid size-7 place-items-center rounded-full bg-white text-teal-800 shadow-sm ring-1 ring-teal-100"><Check className="size-4"/></span>{viText(item)}</div>)}</div></aside>
      <section className="rounded-3xl border border-white bg-white/95 p-5 shadow-[0_24px_70px_rgba(35,66,53,0.10)] sm:p-8 lg:p-9">
        <div className="mb-8 grid grid-cols-3 gap-2">{steps.map((item) => <div key={item.id} className="space-y-2"><div className={`h-1.5 rounded-full ${step >= item.id ? "bg-teal-700" : "bg-slate-100"}`}/><p className={`text-[11px] font-semibold sm:text-xs ${step === item.id ? "text-teal-900" : step > item.id ? "text-slate-600" : "text-slate-400"}`}>{item.title}</p></div>)}</div>
        {step === 1 && <><div className="mb-6"><p className="text-sm font-semibold text-teal-800">{viText("Step 1 · Merchant registration")}</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">{viText("Tell us about your business")}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{viText("We’ll send a one-time verification code to your work email. Your account is created after verification and workspace setup.")}</p></div><form className="space-y-4" onSubmit={(event) => void submitRegistration(event)}><div className="space-y-2"><Label htmlFor="fullName">{viText("Your full name")}</Label><Input id="fullName" autoComplete="name" maxLength={255} value={draft.fullName} onChange={(event) => updateDraft("fullName", event.target.value)} placeholder={viText("Avery Morgan")} required/></div><div className="space-y-2"><Label htmlFor="businessName">{viText("Business name")}</Label><Input id="businessName" autoComplete="organization" maxLength={255} value={draft.businessName} onChange={(event) => updateDraft("businessName", event.target.value)} placeholder={viText("Your travel business")} required/></div><div className="space-y-2"><Label htmlFor="email">{viText("Work email")}</Label><Input id="email" type="email" autoComplete="email" maxLength={255} value={draft.email} onChange={(event) => updateDraft("email", event.target.value)} placeholder={viText("you@yourbusiness.com")} required/></div><Button type="submit" disabled={busy} className="mt-2 h-11 w-full bg-teal-800 hover:bg-teal-900">{busy ? <LoaderCircle className="size-4 animate-spin"/> : <MailCheck className="size-4"/>}{viText("Send verification code")}</Button></form></>}

        {step === 2 && <><button type="button" className="mb-5 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-teal-800" onClick={() => { setStep(1); setError(""); setNotice("") }}><ArrowLeft className="size-4"/>{viText("Edit registration details")}</button><div className="mb-6"><p className="text-sm font-semibold text-teal-800">{viText("Step 2 · Verify your email")}</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">{viText("Enter your 6-digit code")}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{viText("We sent a verification code to")} <strong className="text-slate-700">{draft.email}</strong>.</p></div><form className="space-y-4" onSubmit={(event) => void verifyEmail(event)}><div className="space-y-2"><Label htmlFor="otp">{viText("Verification code")}</Label><Input id="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(event) => { setOtp(event.target.value.replace(/\D/g, "").slice(0, 6)); setError("") }} placeholder="000000" className="h-12 text-center font-mono text-xl tracking-[.4em]" required/></div><Button type="submit" disabled={busy || otp.length !== 6} className="h-11 w-full bg-teal-800 hover:bg-teal-900">{busy ? <LoaderCircle className="size-4 animate-spin"/> : <CheckCircle2 className="size-4"/>}{viText("Verify email")}</Button></form><Button variant="ghost" disabled={busy} onClick={() => void resendOtp()} className="mt-3 w-full text-teal-800"><RefreshCw className="size-4"/>{viText("Resend code")}</Button></>}

        {step === 3 && <><div className="mb-6"><p className="text-sm font-semibold text-teal-800">{viText("Step 3 · Create your workspace")}</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">{viText("Set up your account")}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{viText("Choose a secure password and a unique subdomain for your business.")}</p></div><form className="space-y-4" onSubmit={(event) => void completeRegistration(event)}><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="password">{viText("Password")}</Label><Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required/></div><div className="space-y-2"><Label htmlFor="confirmPassword">{viText("Confirm password")}</Label><Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required/></div></div><div className="space-y-2"><Label htmlFor="workspaceSubdomain">{viText("Workspace subdomain")}</Label><div className="flex min-w-0 items-center rounded-md border border-input bg-white focus-within:ring-2 focus-within:ring-ring"><Input id="workspaceSubdomain" value={subdomain} onChange={(event) => { setSubdomain(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")); setSubdomainAvailable(null); setSubdomainMessage("") }} maxLength={63} minLength={3} pattern="[a-z0-9]+([a-z0-9-]*[a-z0-9])?" className="border-0 shadow-none focus-visible:ring-0" required/></div><div className="flex flex-wrap items-center justify-between gap-2"><p className={`text-xs ${subdomainAvailable === true ? "text-emerald-700" : subdomainAvailable === false ? "text-rose-700" : "text-slate-500"}`}>{viText(subdomainMessage || "This becomes your workspace address; it is not your login.")}</p><button type="button" disabled={busy} onClick={() => void checkSubdomain()} className="text-xs font-semibold text-teal-800 hover:underline">{viText("Check availability")}</button></div></div><div className="border-t border-slate-100 pt-4"><p className="mb-3 text-sm font-semibold text-slate-800">{viText("Business details")} <span className="font-normal text-slate-400">{viText("· optional")}</span></p><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="contactEmail">{viText("Contact email")}</Label><Input id="contactEmail" name="contactEmail" type="email" defaultValue={draft.email}/></div><div className="space-y-2"><Label htmlFor="phone">{viText("Business phone")}</Label><Input id="phone" name="phone" type="tel" autoComplete="tel"/></div><div className="space-y-2 sm:col-span-2"><Label htmlFor="customDomain">{viText("Official website domain")}</Label><Input id="customDomain" name="customDomain" placeholder={viText("yourbusiness.com")}/></div><div className="space-y-2 sm:col-span-2"><Label htmlFor="address">{viText("Business address")}</Label><Input id="address" name="address" autoComplete="street-address"/></div><div className="space-y-2 sm:col-span-2"><Label htmlFor="description">{viText("Business description")}</Label><textarea id="description" name="description" rows={3} maxLength={2000} className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" placeholder={viText("Tell partners about your travel experiences.")}/></div></div></div><Button type="submit" disabled={busy} className="h-11 w-full bg-teal-800 hover:bg-teal-900">{busy ? <LoaderCircle className="size-4 animate-spin"/> : <ArrowRight className="size-4"/>}{viText("Create Merchant account")}</Button></form></>}

        {(error || notice) && <div role={error ? "alert" : "status"} className={`mt-5 rounded-xl border p-3 text-sm leading-5 ${error ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{viText(error || notice)}</div>}
        <p className="mt-7 border-t border-slate-100 pt-5 text-center text-xs leading-5 text-slate-400">{viText("By creating an account, you agree to our")} <Link href="/terms-of-service" className="underline underline-offset-2">{viText("Terms")}</Link> {viText("and")} <Link href="/privacy-policy" className="underline underline-offset-2">{viText("Privacy Policy")}</Link>.</p>
      </section>
    </div>
  </main>
}
