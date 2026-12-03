import { notFound } from "next/navigation"
import { TenantSpecialPage } from "@/components/wireframe-special-pages"
import { WireframeTablePage } from "@/components/wireframe-table-page"
import { tenantTables } from "@/lib/wireframe-mocks"
import { MerchantSettingsPage } from "@/components/merchant-settings-page"
import { MerchantApiPage, type MerchantResource } from "@/components/merchant-api-page"

const apiPages: MerchantResource[] = ["products","campaigns","resellers","tracking-attribution","commissions","conversion-review","bookings","payouts","vouchers","knowledge-documents","campaign-reports","reseller-reports"]
const specialPages = new Set(["campaign-create", "campaign-detail", "ai-content", "settings"])

export function generateStaticParams() {
  return [...new Set([...Object.keys(tenantTables), ...apiPages, ...specialPages])].map((slug) => ({ slug }))
}

export default async function TenantPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ campaign?: string }> }) {
  const { slug } = await params
  const { campaign } = await searchParams
  if (slug === "settings") return <MerchantSettingsPage />
  if (apiPages.includes(slug as MerchantResource)) return <MerchantApiPage slug={slug as MerchantResource} />
  if (slug === "campaign-create") return <MerchantApiPage slug="campaigns" />
  if (specialPages.has(slug)) return <TenantSpecialPage slug={slug} campaignName={campaign} />
  const config = tenantTables[slug]
  if (!config) notFound()
  return <WireframeTablePage config={config} hrefPrefix="/tenant" />
}
