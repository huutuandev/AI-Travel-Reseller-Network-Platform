"use client"

import { viText } from "@/lib/ui-text"
import Link from "next/link"
import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Compass, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ROLE_HOME } from "@/lib/mock-auth"
import { merchantLogin, saveMerchantAuth } from "@/lib/merchant/api"
import { BACKEND_ACCESS_TOKEN_KEY, BACKEND_REFRESH_TOKEN_KEY } from "@/lib/backend-api"

export default function LoginPage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-white text-sm text-slate-500">{viText("Loading sign in…")}</main>}><LoginForm /></Suspense>
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestedNext = searchParams.get("next")
  const customerIntent = searchParams.get("audience") === "customer" || requestedNext?.startsWith("/storefront") === true
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (customerIntent) router.replace("/storefront")
  }, [customerIntent, router])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setMessage("")
    try {
      const tokens = await merchantLogin(email, password)
      const session = saveMerchantAuth(tokens)
      if (session.role === "reseller") {
        window.sessionStorage.setItem(BACKEND_ACCESS_TOKEN_KEY, tokens.accessToken)
        window.sessionStorage.setItem(BACKEND_REFRESH_TOKEN_KEY, tokens.refreshToken)
      } else {
        window.sessionStorage.removeItem(BACKEND_ACCESS_TOKEN_KEY)
        window.sessionStorage.removeItem(BACKEND_REFRESH_TOKEN_KEY)
      }
      router.push(ROLE_HOME[session.role])
    } catch (cause) {
      const error = cause instanceof Error ? cause.message : "Sign in failed."
      setMessage(error.includes("Backend service is unavailable")
        ? "Không thể kết nối máy chủ. Vui lòng thử lại sau."
        : error)
    } finally {
      setSubmitting(false)
    }
  }

  if (customerIntent) return <main className="grid min-h-screen place-items-center bg-white text-sm text-slate-500">{viText("Customer accounts are not required. Returning to the storefront…")}</main>

  return <main className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_0.95fr]">
    <section className="relative hidden overflow-hidden bg-[#eaf2ed] p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
      <div className="relative z-10 -translate-y-2 flex flex-col items-start gap-4"><button type="button" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/") }} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white/80 px-2.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-white hover:text-teal-800" aria-label={viText("Quay lại trang trước")}><ArrowLeft className="size-3.5"/>{viText("Quay lại")}</button><Link href="/" className="flex w-fit items-center gap-2.5 font-semibold"><span className="flex size-9 items-center justify-center rounded-xl bg-teal-800 text-white"><Compass className="size-5"/></span>{viText("Wayfarer Network")}</Link></div>
      <div className="relative z-10 max-w-xl"><p className="text-xs font-semibold uppercase tracking-[.17em] text-teal-800">{viText("Travel further, together")}</p><h1 className="mt-5 text-5xl font-semibold leading-[1.08] tracking-tight">{viText("Good journeys grow through good partners.")}</h1><p className="mt-5 max-w-md text-lg leading-8 text-slate-600">{viText("Bring thoughtful travel experiences to the people who will love them.")}</p></div>
      <div className="relative z-10 rounded-2xl border border-white/80 bg-white/75 p-5 shadow-sm backdrop-blur"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-900"><Compass className="size-5"/></span><span><strong className="block text-sm">{viText("A network built for discovery")}</strong><small className="text-slate-500">{viText("Campaigns, referrals, and partner growth in one place")}</small></span></div></div>
    </section>
    <section className="flex min-h-screen flex-col px-6 py-7 sm:px-12 lg:px-16"><div className="-translate-y-2 flex flex-col items-start gap-4 lg:hidden"><button type="button" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/") }} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-teal-800" aria-label={viText("Quay lại trang trước")}><ArrowLeft className="size-3.5"/>{viText("Quay lại")}</button><Link href="/" className="flex w-fit items-center gap-2 font-semibold"><span className="flex size-9 items-center justify-center rounded-xl bg-teal-800 text-white"><Compass className="size-5"/></span>{viText("Wayfarer Network")}</Link></div><div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12"><p className="text-sm font-medium text-teal-800">{viText("Welcome back")}</p><h2 className="mt-2 text-3xl font-semibold tracking-tight">{viText("Sign in to your workspace")}</h2><p className="mt-2 text-sm text-slate-500">{viText("Use your platform account to continue.")}</p>
      <form className="mt-8 space-y-5" onSubmit={handleSubmit}><div className="space-y-2"><Label htmlFor="email">{viText("Email address")}</Label><Input id="email" type="email" autoComplete="email" placeholder={viText("you@example.com")} value={email} onChange={(event)=>{setEmail(event.target.value);setMessage("")}} required/></div><div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="password">{viText("Password")}</Label><Link href="/forgot-password" className="text-sm font-medium text-teal-800 hover:underline">{viText("Forgot password?")}</Link></div><div className="relative"><Input id="password" type={showPassword?"text":"password"} autoComplete="current-password" placeholder={viText("Enter your password")} value={password} onChange={(event)=>{setPassword(event.target.value);setMessage("")}} className="pr-11" required/><button type="button" onClick={()=>setShowPassword(!showPassword)} aria-label={viText(showPassword?"Hide password":"Show password")} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-slate-700">{showPassword?<EyeOff className="size-4"/>:<Eye className="size-4"/>}</button></div></div><div className="flex items-center gap-2 text-sm text-slate-600"><input id="remember" type="checkbox" className="size-4 rounded border-slate-300 accent-teal-800"/><Label htmlFor="remember" className="font-normal">{viText("Remember me")}</Label></div><Button type="submit" disabled={submitting} className="h-11 w-full bg-teal-800 hover:bg-teal-900">{viText(submitting?"Signing in…":"Sign in")}</Button>{message&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm leading-5 text-red-800">{viText(message)}</p>}</form>
      <p className="mt-5 text-center text-sm text-slate-500">{viText("New to Wayfarer?")} <Link href="/signup" className="font-medium text-teal-800 hover:underline">{viText("Explore the preview")}</Link></p>
      </div><p className="text-center text-xs text-slate-400">{viText("Product preview · Sample data only")}</p></section>
  </main>
}
