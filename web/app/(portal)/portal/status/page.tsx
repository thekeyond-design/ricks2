import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ensureClientRecord } from "@/lib/portal/ensure-client"
import { PortalAccountMissing } from "@/components/portal/portal-account-missing"
import { StatusTracker } from "@/components/portal/status-tracker"
import { ArrowRight, FileText, MessageSquare, CalendarClock } from "lucide-react"
import type { ReturnStatus, TaxReturn, Document } from "@/types/database"
import { TAX_RETURN_CLIENT_COLUMNS } from "@/lib/portal/tax-return-select"

export const metadata = { title: "Return Status | Rick Accounting" }

const SERVICE_LABELS: Record<string, string> = {
  individual_tax: "Individual Tax Return",
  business_tax: "Business Tax Return",
  bookkeeping: "Bookkeeping",
  payroll: "Payroll",
  advisory: "Advisory",
  prior_year: "Prior Year Return",
  irs_notice: "IRS Notice Response",
}

const STEP_HINTS: Record<ReturnStatus, string> = {
  received: "We have your files. Upload any remaining forms so review can start.",
  missing_items: "We need additional items before processing can continue.",
  in_review: "Your preparer is actively working through your return details.",
  ready_to_sign: "Your return is complete and waiting for signatures.",
  filed: "Your return has been submitted to tax authorities.",
  complete: "Everything is complete for this tax year.",
}

export default async function PortalStatusPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const clientId = await ensureClientRecord(user.id)
  if (!clientId) {
    return (
      <div className="py-12">
        <PortalAccountMissing />
      </div>
    )
  }

  const [returnsRes, docsRes] = await Promise.all([
    supabase
      .from("tax_returns")
      .select(TAX_RETURN_CLIENT_COLUMNS)
      .eq("client_id", clientId)
      .order("tax_year", { ascending: false })
      .limit(1),
    supabase.from("documents").select("*").eq("client_id", clientId).order("created_at", { ascending: false }).limit(6),
  ])

  const activeReturn = ((returnsRes.data ?? []) as TaxReturn[])[0] ?? null
  const documents = (docsRes.data ?? []) as Document[]
  const status = (activeReturn?.status ?? "received") as ReturnStatus
  const taxYear = activeReturn?.tax_year ?? new Date().getFullYear() - 1

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-navy/10 bg-gradient-to-br from-navy to-navy-dark px-6 py-6 text-white shadow-lg">
        <h1 className="text-2xl font-bold">Return Timeline</h1>
        <p className="mt-1 text-sm text-white/80">
          Track where your return stands and what to do next.
        </p>
      </section>

      <section className="rounded-2xl border bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-foreground">
              {activeReturn ? `${taxYear} ${SERVICE_LABELS[activeReturn.service_type] ?? activeReturn.service_type}` : `${taxYear} Tax Year`}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{STEP_HINTS[status]}</p>
          </div>
          <span className="inline-flex rounded-full bg-gold-pale px-3 py-1 text-xs font-semibold text-navy">
            {status.replace("_", " ")}
          </span>
        </div>
        <StatusTracker status={status} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Link href="/portal/upload" className="rounded-2xl border bg-white p-4 shadow-sm transition-colors hover:border-gold">
          <UploadCardIcon icon={FileText} />
          <p className="mt-2 text-sm font-semibold text-foreground">Upload More Documents</p>
          <p className="mt-1 text-xs text-muted-foreground">Add missing files to avoid delays.</p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gold">Go to upload <ArrowRight className="h-3 w-3" /></p>
        </Link>
        <Link href="/portal/messages" className="rounded-2xl border bg-white p-4 shadow-sm transition-colors hover:border-gold">
          <UploadCardIcon icon={MessageSquare} />
          <p className="mt-2 text-sm font-semibold text-foreground">Check Messages</p>
          <p className="mt-1 text-xs text-muted-foreground">Review requests from your preparer.</p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gold">Open thread <ArrowRight className="h-3 w-3" /></p>
        </Link>
        <Link href="/portal/schedule" className="rounded-2xl border bg-white p-4 shadow-sm transition-colors hover:border-gold">
          <UploadCardIcon icon={CalendarClock} />
          <p className="mt-2 text-sm font-semibold text-foreground">Book a Review Call</p>
          <p className="mt-1 text-xs text-muted-foreground">Need help? Schedule a quick check-in.</p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gold">Schedule now <ArrowRight className="h-3 w-3" /></p>
        </Link>
      </section>

      {documents.length > 0 ? (
        <section className="rounded-2xl border bg-white shadow-sm">
          <div className="border-b px-4 py-3">
            <h3 className="text-sm font-semibold text-foreground">Recent uploaded files</h3>
          </div>
          <div className="divide-y">
            {documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <p className="truncate text-sm text-foreground">{doc.file_name}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(doc.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

function UploadCardIcon({ icon: Icon }: { icon: typeof FileText }) {
  return (
    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gold-pale text-navy">
      <Icon className="h-4 w-4" />
    </span>
  )
}

