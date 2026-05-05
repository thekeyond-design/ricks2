import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ensureClientRecord } from "@/lib/portal/ensure-client"
import { PortalAccountMissing } from "@/components/portal/portal-account-missing"
import { saveAgentClarification } from "./actions"
import { ArrowRight, Bot, Download, MessageSquare } from "lucide-react"
import type { AgentRun } from "@/types/database"

type AgentQuestion = {
  key: string
  question: string
}

type RunDisplay = {
  id: string
  label: string
  createdAt: string
  taxYear: number
  summary: string | null
  publishedClientMessage: string | null
  recommendedSteps: string[]
  missingItems: string[]
  questions: AgentQuestion[]
  exportArtifactIds: string[]
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((v) => typeof v === "string").map((v) => v.trim()).filter(Boolean)
}

function toTaxYear(raw: unknown, fallbackDate: string): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw
  if (typeof raw === "string") {
    const parsed = Number.parseInt(raw, 10)
    if (Number.isFinite(parsed)) return parsed
  }
  const d = new Date(fallbackDate)
  return Number.isFinite(d.getTime()) ? d.getFullYear() - 1 : new Date().getFullYear() - 1
}

function extractQuestions(runId: string, output: Record<string, unknown>): AgentQuestion[] {
  const out: AgentQuestion[] = []

  const deductionMatrix = Array.isArray(output.deduction_matrix) ? output.deduction_matrix : []
  deductionMatrix.forEach((item, idx) => {
    if (!item || typeof item !== "object") return
    const q = (item as Record<string, unknown>).client_question
    if (typeof q === "string" && q.trim()) {
      out.push({
        key: `agent_clarification:${runId}:deduction:${idx}`,
        question: q.trim(),
      })
    }
  })

  const flaggedItems = Array.isArray(output.flagged_items) ? output.flagged_items : []
  flaggedItems.forEach((item, idx) => {
    if (!item || typeof item !== "object") return
    const q = (item as Record<string, unknown>).client_question
    if (typeof q === "string" && q.trim()) {
      out.push({
        key: `agent_clarification:${runId}:flagged:${idx}`,
        question: q.trim(),
      })
    }
  })

  return out
}

function toRunDisplay(run: AgentRun): RunDisplay {
  const output = (run.output_payload ?? {}) as Record<string, unknown>
  const input = (run.input_payload ?? {}) as Record<string, unknown>
  const recommendedSteps = toStringArray(output.recommended_next_steps)
  const rawMissing = output.missing_items
  const missingItems = Array.isArray(rawMissing)
    ? rawMissing
        .map((item) => {
          if (typeof item === "string") return item.trim()
          if (item && typeof item === "object") {
            const label = (item as Record<string, unknown>).label
            if (typeof label === "string") return label.trim()
            const name = (item as Record<string, unknown>).name
            if (typeof name === "string") return name.trim()
          }
          return ""
        })
        .filter(Boolean)
    : []
  const summary = typeof output.summary === "string" && output.summary.trim() ? output.summary.trim() : null
  const publishedClientMessage =
    typeof output.published_client_message === "string" && output.published_client_message.trim()
      ? output.published_client_message.trim()
      : null

  const label = run.agent_kind === "bookkeeping" ? "Bookkeeping assistant" : "Tax assistant"
  const exportArtifactIds = toStringArray(output.export_artifact_ids)

  return {
    id: run.id,
    label,
    createdAt: run.created_at,
    taxYear: toTaxYear(input.taxYear, run.created_at),
    summary,
    publishedClientMessage,
    recommendedSteps,
    missingItems,
    questions: extractQuestions(run.id, output),
    exportArtifactIds,
  }
}

export const metadata = { title: "Agent Updates | Rick Accounting" }

export default async function PortalAgentStatusPage() {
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

  const [runsRes, answersRes] = await Promise.all([
    supabase
      .from("agent_runs")
      .select("id, status, agent_kind, input_payload, output_payload, created_at")
      .eq("client_id", clientId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("organizer_answers")
      .select("question_key, answer")
      .eq("client_id", clientId)
      .like("question_key", "agent_clarification:%"),
  ])

  const runs = ((runsRes.data ?? []) as AgentRun[]).map(toRunDisplay)
  const answerRows = (answersRes.data ?? []) as { question_key: string; answer: string }[]
  const answers = new Map(answerRows.map((r) => [r.question_key, r.answer]))

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-navy/10 bg-gradient-to-br from-navy to-navy-dark px-6 py-6 text-white shadow-lg">
        <h1 className="text-2xl font-bold">Agent Status</h1>
        <p className="mt-1 text-sm text-white/80">
          Review approved updates from our team and answer any follow-up questions in plain language.
        </p>
      </section>

      {runs.length === 0 ? (
        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <p className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            In Progress
          </p>
          <h2 className="mt-3 text-sm font-semibold text-foreground">No approved run updates yet</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Your file is still being reviewed. We post approved updates here as soon as they are ready.
          </p>
          <Link href="/portal/messages" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline">
            Open messages <ArrowRight className="h-3 w-3" />
          </Link>
        </section>
      ) : (
        <div className="space-y-4">
          {runs.map((run) => {
            const unanswered = run.questions.filter((q) => !answers.get(q.key)?.trim())
            const statusLabel = unanswered.length > 0 || run.missingItems.length > 0
              ? "Needs Your Input"
              : run.summary || run.recommendedSteps.length > 0
                ? "Complete"
                : "In Progress"

            return (
              <section key={run.id} className="rounded-2xl border bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="inline-flex items-center gap-1 text-xs font-semibold text-navy">
                      <Bot className="h-3.5 w-3.5" />
                      {run.label}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      Tax year {run.taxYear}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Approved update from {new Date(run.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    statusLabel === "Complete"
                      ? "bg-emerald-100 text-emerald-800"
                      : statusLabel === "Needs Your Input"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-slate-100 text-slate-700"
                  }`}>
                    {statusLabel}
                  </span>
                </div>

                {run.summary ? (
                  <p className="mt-3 text-sm leading-relaxed text-foreground">{run.summary}</p>
                ) : null}
                {!run.summary && run.publishedClientMessage ? (
                  <p className="mt-3 text-sm leading-relaxed text-foreground">{run.publishedClientMessage}</p>
                ) : null}

                {run.recommendedSteps.length > 0 ? (
                  <div className="mt-4 rounded-xl border border-border bg-muted/20 p-3">
                    <p className="text-xs font-semibold text-foreground">Recommended next steps</p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-foreground/80">
                      {run.recommendedSteps.map((step, idx) => (
                        <li key={`${run.id}-step-${idx}`}>{step}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {run.missingItems.length > 0 ? (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <p className="text-xs font-semibold text-amber-950">Items still needed</p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-900">
                      {run.missingItems.map((item, idx) => (
                        <li key={`${run.id}-missing-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {run.questions.length > 0 ? (
                  <div className="mt-4 space-y-3 rounded-xl border border-border p-3">
                    <p className="text-xs font-semibold text-foreground">Clarification questions</p>
                    {run.questions.map((q) => {
                      const existing = answers.get(q.key) ?? ""
                      return (
                        <form key={q.key} action={saveAgentClarification} className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
                          <input type="hidden" name="run_id" value={run.id} />
                          <input type="hidden" name="question_key" value={q.key} />
                          <input type="hidden" name="tax_year" value={run.taxYear} />
                          <p className="text-xs font-medium text-foreground">{q.question}</p>
                          <textarea
                            name="answer"
                            rows={3}
                            required
                            defaultValue={existing}
                            placeholder="Type your answer in plain language..."
                            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
                          />
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-[11px] text-muted-foreground">
                              {existing ? "Saved previously. Update anytime." : "Your response helps us finalize your file."}
                            </p>
                            <button
                              type="submit"
                              className="inline-flex h-9 items-center rounded-lg bg-gold px-3 text-xs font-semibold text-white hover:bg-gold/90"
                            >
                              Save answer
                            </button>
                          </div>
                        </form>
                      )
                    })}
                  </div>
                ) : null}

                {run.exportArtifactIds.length > 0 ? (
                  <div className="mt-4 rounded-xl border border-border bg-white p-3">
                    <p className="text-xs font-semibold text-foreground">Downloads</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {run.exportArtifactIds.map((artifactId, idx) => (
                        <a
                          key={`${run.id}-export-${artifactId}-${idx}`}
                          href={`/api/client/export-artifact/${artifactId}`}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-navy hover:border-gold hover:text-gold"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download summary {run.exportArtifactIds.length > 1 ? idx + 1 : ""}
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="mt-4">
                  <Link href="/portal/messages" className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Ask a question about this update
                  </Link>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
