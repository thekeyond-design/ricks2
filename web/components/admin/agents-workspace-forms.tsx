"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import {
  createTestAreaClient,
  queueQuickAgentRun,
  uploadTestAreaDocument,
  type AgentsActionResult,
} from "@/app/(admin)/console/[staffSegment]/admin/agents/actions"

type ClientOption = {
  id: string
  profile_id: string
  entity_name: string | null
}

function clientLabel(c: ClientOption, nameByProfile: Record<string, string>) {
  const name = nameByProfile[c.profile_id] ?? "Client"
  return c.entity_name ? `${name} · ${c.entity_name}` : name
}

function Feedback({ result }: { result: AgentsActionResult | null }) {
  if (!result) return null
  return (
    <p
      role={result.ok ? "status" : "alert"}
      className={`mt-2 rounded-lg px-3 py-2 text-xs ${
        result.ok
          ? "border border-emerald-200 bg-emerald-50 text-emerald-950"
          : "border border-rose-200 bg-rose-50 text-rose-950"
      }`}
    >
      {result.ok ? result.message : result.error}
    </p>
  )
}

function runAction(
  fn: (fd: FormData) => Promise<AgentsActionResult>,
  fd: FormData,
  setResult: (r: AgentsActionResult | null) => void,
  startTransition: (cb: () => void) => void,
  refresh: () => void,
  onOk?: () => void
) {
  setResult(null)
  startTransition(async () => {
    const res = await fn(fd)
    setResult(res)
    if (res.ok) {
      onOk?.()
      refresh()
    }
  })
}

export function AgentsWorkspaceForms({
  clients,
  testClients,
  nameByProfile,
}: {
  clients: ClientOption[]
  testClients: ClientOption[]
  nameByProfile: Record<string, string>
}) {
  const [quickResult, setQuickResult] = useState<AgentsActionResult | null>(null)
  const [createResult, setCreateResult] = useState<AgentsActionResult | null>(null)
  const [uploadResult, setUploadResult] = useState<AgentsActionResult | null>(null)
  const [testRunResult, setTestRunResult] = useState<AgentsActionResult | null>(null)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function runQuick(form: HTMLFormElement, mode: "tax" | "bookkeeping" | "advisory", setResult: (r: AgentsActionResult | null) => void) {
    const fd = new FormData(form)
    fd.set("mode", mode)
    runAction(queueQuickAgentRun, fd, setResult, startTransition, () => router.refresh())
  }

  return (
    <>
      <section className="rounded-xl border border-[#F3F4F6] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Quick Run</p>
        <form
          onSubmit={(e) => e.preventDefault()}
          className="mt-3 grid gap-3 md:grid-cols-[minmax(16rem,1fr)_auto_auto_auto]"
        >
          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700">Client</span>
            <select
              name="clientId"
              required
              defaultValue={clients[0]?.id ?? ""}
              disabled={clients.length === 0 || pending}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40 disabled:bg-slate-100"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {clientLabel(c, nameByProfile)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={clients.length === 0 || pending}
            onClick={(e) => {
              const form = e.currentTarget.form
              if (form) runQuick(form, "tax", setQuickResult)
            }}
            className="inline-flex h-10 items-center justify-center gap-2 self-end rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Run Tax Agent
          </button>
          <button
            type="button"
            disabled={clients.length === 0 || pending}
            onClick={(e) => {
              const form = e.currentTarget.form
              if (form) runQuick(form, "bookkeeping", setQuickResult)
            }}
            className="inline-flex h-10 items-center justify-center gap-2 self-end rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Run Bookkeeping Agent
          </button>
          <button
            type="button"
            disabled={clients.length === 0 || pending}
            onClick={(e) => {
              const form = e.currentTarget.form
              if (form) runQuick(form, "advisory", setQuickResult)
            }}
            className="inline-flex h-10 items-center justify-center gap-2 self-end rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Run Advisory Agent
          </button>
        </form>
        <Feedback result={quickResult} />
      </section>

      <section className="rounded-xl border border-[#F3F4F6] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Test Area</p>
            <p className="mt-1 text-xs text-slate-600">
              Create sample clients, upload test documents, and run existing agent modes without touching production
              folders.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">
            Test clients: {testClients.length}
          </span>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const form = e.currentTarget
              const fd = new FormData(form)
              runAction(createTestAreaClient, fd, setCreateResult, startTransition, () => router.refresh(), () => form.reset())
            }}
            className="rounded-lg border border-slate-200 p-3"
          >
            <p className="text-xs font-semibold text-slate-700">Create test client</p>
            <div className="mt-2 space-y-2">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Full name</span>
                <input
                  type="text"
                  name="fullName"
                  placeholder="John Doe"
                  required
                  disabled={pending}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Email (optional)</span>
                <input
                  type="email"
                  name="email"
                  placeholder="john.doe@example.com"
                  disabled={pending}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Entity name (optional)</span>
                <input
                  type="text"
                  name="entityName"
                  placeholder="Doe Holdings LLC"
                  disabled={pending}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Primary filing state</span>
                <input
                  type="text"
                  name="primaryState"
                  defaultValue="NC"
                  maxLength={2}
                  disabled={pending}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm uppercase outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={pending}
              className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54] disabled:opacity-60"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Create test client
            </button>
            <Feedback result={createResult} />
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              runAction(uploadTestAreaDocument, fd, setUploadResult, startTransition, () => router.refresh())
            }}
            className="rounded-lg border border-slate-200 p-3"
          >
            <p className="text-xs font-semibold text-slate-700">Upload test document</p>
            <div className="mt-2 space-y-2">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Test client</span>
                <select
                  name="clientId"
                  required
                  defaultValue={testClients[0]?.id ?? ""}
                  disabled={testClients.length === 0 || pending}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40 disabled:bg-slate-100"
                >
                  {testClients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {clientLabel(client, nameByProfile)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Document file (max 15MB)</span>
                <input
                  type="file"
                  name="document"
                  required
                  disabled={testClients.length === 0 || pending}
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.xls,.xlsx"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-slate-700 disabled:bg-slate-100"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={testClients.length === 0 || pending}
              className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Upload test document
            </button>
            <Feedback result={uploadResult} />
          </form>

          <form onSubmit={(e) => e.preventDefault()} className="rounded-lg border border-slate-200 p-3">
            <p className="text-xs font-semibold text-slate-700">Run test client agent</p>
            <div className="mt-2 space-y-2">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Test client</span>
                <select
                  name="clientId"
                  required
                  defaultValue={testClients[0]?.id ?? ""}
                  disabled={testClients.length === 0 || pending}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40 disabled:bg-slate-100"
                >
                  {testClients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {clientLabel(client, nameByProfile)}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-[11px] text-slate-500">Uses the same queue logic as Quick Run.</p>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <button
                type="button"
                disabled={testClients.length === 0 || pending}
                onClick={(e) => {
                  const form = e.currentTarget.form
                  if (form) runQuick(form, "tax", setTestRunResult)
                }}
                className="h-10 rounded-lg bg-[#1B3D72] px-3 text-xs font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Tax
              </button>
              <button
                type="button"
                disabled={testClients.length === 0 || pending}
                onClick={(e) => {
                  const form = e.currentTarget.form
                  if (form) runQuick(form, "bookkeeping", setTestRunResult)
                }}
                className="h-10 rounded-lg bg-[#1B3D72] px-3 text-xs font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Bookkeeping
              </button>
              <button
                type="button"
                disabled={testClients.length === 0 || pending}
                onClick={(e) => {
                  const form = e.currentTarget.form
                  if (form) runQuick(form, "advisory", setTestRunResult)
                }}
                className="h-10 rounded-lg bg-[#1B3D72] px-3 text-xs font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Advisory
              </button>
            </div>
            <Feedback result={testRunResult} />
          </form>
        </div>
      </section>
    </>
  )
}
