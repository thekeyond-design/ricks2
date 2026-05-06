import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ensureClientRecord } from "@/lib/portal/ensure-client"
import { PortalAccountMissing } from "@/components/portal/portal-account-missing"
import { saveOrganizer } from "./actions"
import { ClipboardCheck, Sparkles } from "lucide-react"

export const metadata = { title: "Tax Organizer | Rick Accounting" }

const QUESTIONS = [
  { key: "w2_income", label: "I received W-2 income from one or more employers." },
  { key: "self_employed", label: "I had self-employed, freelance, or 1099 income." },
  { key: "retirement_distributions", label: "I took money from retirement, pension, IRA, or 401(k)." },
  { key: "marketplace_1095a", label: "I had Marketplace health insurance (Form 1095-A)." },
  { key: "dependents_changed", label: "My dependents or family situation changed this year." },
  { key: "childcare_or_tuition", label: "I paid childcare, tuition, or student loan interest." },
  { key: "home_purchase_sale", label: "I bought, sold, or refinanced a home or rental property." },
  { key: "crypto_or_investments", label: "I had stock, crypto, or other investment activity." },
  { key: "business_activity_changed", label: "I started, closed, or changed business activity." },
  { key: "irs_letters", label: "I received an IRS or state tax notice." },
] as const

export default async function OrganizerPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>
}) {
  const sp = await searchParams
  const sensitiveError = sp.error === "sensitive"
  const rateError = sp.error === "rate"
  const saved = sp.saved === "1"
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

  const taxYear = new Date().getFullYear() - 1
  const { data } = await supabase
    .from("organizer_answers")
    .select("question_key, answer")
    .eq("client_id", clientId)
    .eq("tax_year", taxYear)

  const rows = (data ?? []) as { question_key: string; answer: string }[]
  const answers = new Map(rows.map((row) => [row.question_key, String(row.answer)]))

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-navy/10 bg-gradient-to-br from-navy to-navy-dark px-6 py-6 text-white shadow-lg">
        <h1 className="text-2xl font-bold">Smart Tax Organizer</h1>
        <p className="mt-1 text-sm text-white/80">
          Answer a few quick items so our team can spot missing documents and potential savings early.
        </p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium">
          <Sparkles className="h-3.5 w-3.5" /> Tax year {taxYear}
        </p>
      </section>

      {sensitiveError ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          Please do not type SSNs or full ID numbers in notes. Upload scanned documents through the secure upload page.
        </p>
      ) : null}
      {rateError ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          You are saving updates too quickly. Please wait a minute and try again.
        </p>
      ) : null}
      {saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          Organizer saved.
        </p>
      ) : null}

      <form action={saveOrganizer} className="space-y-4">
        <input type="hidden" name="tax_year" value={taxYear} />

        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="mb-1 text-sm font-semibold text-foreground">Yearly checklist</h2>
          <p className="mb-4 text-xs text-muted-foreground">Check every item that applies to you this year.</p>
          <div className="space-y-3">
            {QUESTIONS.map((q) => (
              <label
                key={q.key}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-gold/50"
              >
                <input
                  type="checkbox"
                  name={q.key}
                  defaultChecked={answers.get(q.key) === "yes"}
                  className="mt-0.5 h-4 w-4 rounded border-input text-gold focus:ring-gold"
                />
                <span className="text-sm text-foreground">{q.label}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <label htmlFor="additional_notes" className="mb-2 block text-sm font-semibold text-foreground">
            Notes for your preparer (optional)
          </label>
          <textarea
            id="additional_notes"
            name="additional_notes"
            rows={4}
            maxLength={2000}
            defaultValue={answers.get("additional_notes") ?? ""}
            placeholder="Anything else we should know before preparing your return?"
            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Keep sensitive IDs (full SSN/bank numbers) out of free-text notes.
          </p>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-gold px-5 text-sm font-semibold text-white transition-colors hover:bg-gold/90"
          >
            <ClipboardCheck className="h-4 w-4" /> Save organizer
          </button>
        </div>
      </form>
    </div>
  )
}

