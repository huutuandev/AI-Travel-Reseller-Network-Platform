"use client"

import { useMemo, useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { getDemoSession, getDemoSessionSnapshot, ROLE_HOME, subscribeDemoSession } from "@/lib/mock-auth"
import { viText } from "@/lib/ui-text"

export function HomeNavActions() {
  const snapshot = useSyncExternalStore(
    subscribeDemoSession,
    getDemoSessionSnapshot,
    () => "__hydrating__",
  )
  const session = useMemo(
    () => snapshot && !snapshot.startsWith("__") ? getDemoSession() : null,
    [snapshot],
  )

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link href="/storefront" className="hidden px-3 py-2 text-sm font-medium text-slate-700 sm:inline-flex">
        {viText("Preview storefront")}
      </Link>
      {session ? (
        <>
          <span className="max-w-28 truncate px-2 py-2 text-sm font-medium text-slate-700 sm:max-w-44 sm:px-3" title={session.name}>
            {session.name}
          </span>
          <Link href={ROLE_HOME[session.role]} className="inline-flex items-center gap-2 rounded-full bg-teal-800 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-teal-900">
            Vào bảng điều khiển <ArrowRight className="size-4" />
          </Link>
        </>
      ) : (
        <>
          <Link href="/login" className="hidden px-3 py-2 text-sm font-medium text-slate-700 sm:inline-flex">
            {viText("Sign in")}
          </Link>
          <Link href="/signup" className="inline-flex items-center gap-2 rounded-full bg-teal-800 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-teal-900">
            {viText("Get started")} <ArrowRight className="size-4" />
          </Link>
        </>
      )}
    </div>
  )
}