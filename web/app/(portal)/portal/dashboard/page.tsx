import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { StatusTracker } from "@/components/portal/status-tracker"
import {
  Upload,
  MessageSquare,
  Calendar,
  FileText,
  ArrowRight,
  Inbox,
  ShieldCheck,
  Clock3,
  CircleCheckBig,
  Sparkles,
} from "lucide-react"
import type { ReturnStatus, TaxReturn, Document, Message } from "@/types/database"
import { TAX_RETURN_CLIENT_COLUMNS } from "@/lib/portal/tax-return-select"
import { getTaxSeasonPublicContext } from "@/lib/tax-season"
import { IntakeClaimBanner } from "@/components/portal/intake-claim-banner"
import { PortalOnboardingWelcome } from "@/components/portal/portal-onboarding-welcome"
import { PortalOnboardingWizard } from "@/components/portal/portal-onboarding-wizard"
import { PortalLatestUpdateCard } from "@/components/portal/portal-latest-update-card"
import { ClientReadyReportCard } from "@/components/portal/client-ready-report-card"
import {
  fetchApprovedArtifactsForRun,
  fetchLatestApprovedAgentUpdate,
} from "@/lib/portal/approved-agent-update"
import { CLIENT_RETURN_STATUS } from "@/lib/agent-run-status-copy"

const SERVICE_LABELS: Record<string, string> = {
  individual_tax: "Individual Tax Return",
  business_tax:   "Business Tax Return",
  bookkeeping:    "Bookkeeping",
  payroll:        "Payroll",
  advisory:       "Advisory",
  prior_year:     "Prior Year Return",
  irs_notice:     "IRS Notice Response",
}

export default async function PortalDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ onboarding?: string }>
}) {
  const sp = await searchParams
  const showOnboardingWelcome = sp.onboarding === "1"

  const supabase = await createClient()
  const season = getTaxSeasonPublicContext()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const firstName = (user.user_metadata?.full_name as string | undefined)
    ?.split(" ")[0] ?? "there"

  // fetch client record
  const clientRes = await supabase
    .from("clients")
    .select("id, primary_state, filing_states, multi_state_filer, moved_this_year, bookkeeping_mode, onboarding_completed_at, needs_bookkeeping, uses_quickbooks")
    .eq("profile_id", user.id)
    .maybeSingle()

  const clientRow = (clientRes.data as {
    id: string
    primary_state: string | null
    filing_states: string[] | null
    multi_state_filer: boolean | null
    moved_this_year: boolean | null
    bookkeeping_mode: "quickbooks_partner" | "full_agent" | null
    onboarding_completed_at: string | null
    needs_bookkeeping: boolean | null
    uses_quickbooks: boolean | null
  } | null)
  const clientId = clientRow?.id ?? null
  const onboardingCompleted = !!clientRow?.onboarding_completed_at

  let taxReturns: TaxReturn[]       = []
  let documents:  Document[]        = []
  let unreadCount                   = 0
  let latestApprovedUpdate          = null as Awaited<ReturnType<typeof fetchLatestApprovedAgentUpdate>>
  let approvedArtifacts: Awaited<ReturnType<typeof fetchApprovedArtifactsForRun>> = []

  if (clientId) {
    const [returnsRes, docsRes, msgsRes] = await Promise.all([
      supabase
        .from("tax_returns")
        .select(TAX_RETURN_CLIENT_COLUMNS)
        .eq("client_id", clientId)
        .order("tax_year", { ascending: false })
        .limit(5),
      supabase
        .from("documents")
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false })
        .limit(4),
      supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("client_id", clientId)
        .is("read_at", null)
        .eq("sender_role", "staff"),
    ])

    taxReturns  = (returnsRes.data  ?? []) as TaxReturn[]
    documents   = (docsRes.data     ?? []) as Document[]
    unreadCount = msgsRes.count     ?? 0

    latestApprovedUpdate = await fetchLatestApprovedAgentUpdate(supabase, clientId)
    if (latestApprovedUpdate) {
      approvedArtifacts = await fetchApprovedArtifactsForRun(
        supabase,
        clientId,
        latestApprovedUpdate.runId
      )
    }
  }

  const activeReturn = taxReturns[0] ?? null
  const taxYear      = activeReturn?.tax_year ?? season.filingReturnYear
  const latestDocument = documents[0] ?? null
  const status = (activeReturn?.status ?? "received") as ReturnStatus
  const statusLabelMap: Record<ReturnStatus, string> = {
    received: "Received",
    missing_items: "Missing Items",
    in_review: "In Review",
    ready_to_sign: "Ready to Sign",
    filed: "Filed",
    complete: "Complete",
  }

  const needsUpload = status === "missing_items"
  const returnStatusHint = CLIENT_RETURN_STATUS[status]?.hint ?? ""
  const bookkeepingSummary =
    clientRow?.needs_bookkeeping === true
      ? clientRow.uses_quickbooks
        ? "Bookkeeping mode: QuickBooks Partner"
        : "Bookkeeping mode: Full Agent"
      : clientRow?.needs_bookkeeping === false
        ? "Bookkeeping: Not requested"
        : null
  const filingStates = (clientRow?.filing_states ?? []).filter(Boolean)
  const locationSummary = clientRow?.primary_state
    ? filingStates.length > 1
      ? `Tax location: ${clientRow.primary_state} primary · multi-state (${filingStates.join(", ")})`
      : `Tax location: ${clientRow.primary_state} primary`
    : null

  const quickActions = [
    {
      label: "Upload Documents",
      href: "/portal/upload",
      icon: Upload,
      desc: "Add W-2s, 1099s, and supporting forms.",
      tone: "gold",
    },
    {
      label: "Messages",
      href: "/portal/messages",
      icon: MessageSquare,
      desc: unreadCount > 0 ? `${unreadCount} unread message${unreadCount > 1 ? "s" : ""}` : "Chat securely with your preparer.",
      badge: unreadCount,
      tone: "navy",
    },
    {
      label: "Schedule",
      href: "/portal/schedule",
      icon: Calendar,
      desc: "Book a phone, virtual, or office appointment.",
      tone: "slate",
    },
    {
      label: "Organizer",
      href: "/portal/organizer",
      icon: FileText,
      desc: "Answer guided questions to speed your return.",
      tone: "green",
    },
    {
      label: "Return Copy",
      href: "/portal/status",
      icon: FileText,
      desc: "View or request your return package.",
      tone: "navy",
    },
  ]

  return (
    <div className="space-y-6">
      {showOnboardingWelcome && onboardingCompleted ? <PortalOnboardingWelcome /> : null}

      {clientId && !onboardingCompleted ? (
        <PortalOnboardingWizard
          defaultPrimaryState={clientRow?.primary_state ?? "NC"}
          defaultMultiStateFiler={clientRow?.multi_state_filer ?? null}
          defaultMovedThisYear={clientRow?.moved_this_year ?? null}
          defaultFilingStates={clientRow?.filing_states ?? null}
          defaultNeedsBookkeeping={clientRow?.needs_bookkeeping ?? null}
          defaultUsesQuickbooks={clientRow?.uses_quickbooks ?? null}
        />
      ) : null}

      {!clientId ? (
        <section
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-950 shadow-sm"
        >
          <p className="font-semibold text-foreground">We don&apos;t see a client file linked to this login yet</p>
          <p className="mt-2 text-foreground/85">
            If you just signed up after paying, the office may still be attaching your profile. If you expected portal
            access, message us — we fix this quickly.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link
              href="/portal/messages"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-dark"
            >
              Open messages
            </Link>
            <Link
              href="/contact#schedule"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-gold"
            >
              Contact the office
            </Link>
            <Link
              href="/get-started#discovery"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-gold"
            >
              New client onboarding
            </Link>
          </div>
        </section>
      ) : null}

      <section className="relative overflow-hidden rounded-2xl border border-navy/10 bg-gradient-to-br from-navy to-navy-dark px-6 py-6 text-white shadow-lg">
        <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gold/20 blur-2xl" aria-hidden />
        <div className="absolute -left-12 -bottom-16 h-44 w-44 rounded-full bg-white/10 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide">
              <Sparkles className="h-3.5 w-3.5" /> Client Portal
            </p>
            <h1 className="mt-3 text-2xl font-bold leading-tight md:text-3xl">
              Welcome back, {firstName}.
            </h1>
            <p className="mt-1 text-sm text-white/80">
              Here&apos;s your live progress for tax year {taxYear}.
            </p>
            <p className="mt-3 max-w-xl text-xs leading-relaxed text-white/70">{season.dashboardSeasonNote}</p>
            {season.dashboardSecondaryNote ? (
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-white/60">{season.dashboardSecondaryNote}</p>
            ) : null}
            <p className="mt-2 text-[11px] text-white/50">Filing dates follow Eastern US ({season.timeZone}).</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center md:min-w-[320px]">
            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-3">
              <p className="text-[11px] uppercase tracking-wide text-white/70">Status</p>
              <p className="mt-1 text-sm font-semibold">{statusLabelMap[status]}</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-3">
              <p className="text-[11px] uppercase tracking-wide text-white/70">Documents</p>
              <p className="mt-1 text-sm font-semibold">{documents.length}</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-3">
              <p className="text-[11px] uppercase tracking-wide text-white/70">Unread</p>
              <p className="mt-1 text-sm font-semibold">{unreadCount}</p>
            </div>
          </div>
        </div>
      </section>

      <IntakeClaimBanner />

      {bookkeepingSummary || locationSummary ? (
        <section className="rounded-xl border bg-white px-4 py-3 shadow-sm">
          <p className="text-xs text-muted-foreground">Workspace profile</p>
          {locationSummary ? <p className="mt-1 text-sm font-medium text-foreground">{locationSummary}</p> : null}
          {bookkeepingSummary ? <p className="mt-1 text-sm font-medium text-foreground">{bookkeepingSummary}</p> : null}
        </section>
      ) : null}

      {clientId ? (
        <>
          <PortalLatestUpdateCard update={latestApprovedUpdate} needsUpload={needsUpload} />
          <ClientReadyReportCard artifacts={approvedArtifacts} />
        </>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-foreground">Return Status</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {activeReturn
                  ? `${taxYear} · ${SERVICE_LABELS[activeReturn.service_type] ?? activeReturn.service_type}`
                  : `${taxYear} Tax Year`}
              </p>
            </div>
            {activeReturn ? (
              <Link
                href="/portal/status"
                className="inline-flex h-11 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:border-gold hover:text-gold"
              >
                Full timeline <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>

          {activeReturn ? (
            <StatusTracker status={status} />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 py-12 text-center">
              <Inbox className="mb-3 h-10 w-10 text-muted-foreground/35" />
              <p className="text-sm font-medium text-foreground">No active return yet</p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Once our office opens a return for you, your progress tracker appears here. Upload documents anytime so we
                can get started.
              </p>
              <Link
                href="/portal/upload"
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-lg bg-gold px-4 text-sm font-semibold text-white transition-colors hover:bg-gold/90"
              >
                <Upload className="h-4 w-4" /> Upload first documents
              </Link>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border bg-gold-pale p-4 shadow-sm">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy">
              <Clock3 className="h-3.5 w-3.5" />
              Next best step
            </p>
            <p className="mt-2 text-sm leading-relaxed text-navy-dark">{returnStatusHint}</p>
            <Link
              href={needsUpload ? "/portal/upload" : "/portal/messages"}
              className="mt-3 inline-flex h-11 items-center gap-1 text-sm font-semibold text-navy hover:text-navy-dark"
            >
              {needsUpload ? "Upload documents" : "Open messages"} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-gold" />
              Security reminder
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Use secure upload and secure messages only. Please avoid sharing sensitive tax data over regular email.
            </p>
          </div>
        </aside>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Quick Actions</h2>
          <p className="text-xs text-muted-foreground">Fast ways to move your return forward</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map(({ label, href, icon: Icon, desc, badge, tone }) => (
            <Link
              key={href}
              href={href}
              className={`relative group overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                tone === "gold"
                  ? "hover:border-gold"
                  : tone === "navy"
                    ? "hover:border-navy/40"
                    : tone === "green"
                      ? "hover:border-emerald-400/60"
                      : "hover:border-slate-400/50"
              }`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 ${
                  tone === "gold"
                    ? "bg-gold"
                    : tone === "navy"
                      ? "bg-navy"
                      : tone === "green"
                        ? "bg-emerald-500"
                        : "bg-slate-400"
                }`}
                aria-hidden
              />
              {badge ? (
                <span className="absolute right-3 top-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-gold px-1.5 text-[10px] font-bold text-white">
                  {badge}
                </span>
              ) : null}
              <Icon className="mb-2 h-5 w-5 text-gold" />
              <p className="text-sm font-semibold text-foreground leading-tight">{label}</p>
              <p className="mt-1 text-xs text-muted-foreground leading-snug">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {documents.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Recent Documents</h2>
            <Link href="/portal/upload" className="inline-flex h-10 items-center gap-1 text-xs font-semibold text-gold hover:underline">
              Upload more <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="rounded-2xl border bg-white shadow-sm divide-y">
            {documents.map((doc) => (
              <div key={doc.id} className="flex items-center gap-3 px-4 py-3.5">
                <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground truncate">{doc.file_name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {new Date(doc.created_at).toLocaleDateString("en-US", {
                      month: "short", day: "numeric", year: "numeric",
                    })}
                  </p>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  doc.scan_status === "clean"   ? "bg-emerald-50 text-emerald-700" :
                  doc.scan_status === "flagged" ? "bg-red-50 text-red-700" :
                                                  "bg-muted text-muted-foreground"
                }`}>
                  {doc.scan_status === "clean" ? "Received" : doc.scan_status === "flagged" ? "Review needed" : "Processing"}
                </span>
                <Link href={`/portal/documents/${doc.id}/view`} className="text-[11px] font-semibold text-gold hover:underline">
                  View
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {documents.length === 0 && activeReturn && (
        <section className="rounded-2xl border border-dashed bg-muted/20 px-6 py-10 text-center">
          <CircleCheckBig className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground">No documents uploaded yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Upload your W-2s, 1099s, and other forms to keep things moving.
          </p>
          <Link
            href="/portal/upload"
            className="mt-3 inline-flex h-11 items-center gap-2 text-sm font-semibold text-gold hover:underline"
          >
            Upload now <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      )}

      {latestDocument && (
        <section className="rounded-2xl border bg-white px-4 py-3 shadow-sm">
          <p className="text-xs text-muted-foreground">
            Last upload: <span className="font-semibold text-foreground">{latestDocument.file_name}</span> on{" "}
            {new Date(latestDocument.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </section>
      )}
    </div>
  )
}
