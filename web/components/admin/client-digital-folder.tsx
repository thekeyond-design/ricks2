"use client"

import Link from "next/link"
import { createContext, useContext, useMemo, useState } from "react"
import { ArrowLeft, ArrowUpRight, Bot, Building2, FileText, Hash, MessageSquare, User } from "lucide-react"
import { DocumentPreviewDrawer } from "@/components/admin/document-preview-drawer"
import { AgentLogicTerminal } from "@/components/admin/agent-logic-terminal"
import { cn } from "@/lib/utils"

export type ClientTimelineEvent =
  | {
      kind: "document"
      id: string
      at: string
      file_name: string
      subtitle: string
      scan_status: string
      mime_type: string | null
    }
  | { kind: "message"; id: string; at: string; sender_role: "client" | "staff"; body: string }
  | { kind: "agent"; id: string; at: string; status: string; goal: string }

type AgentLogicRun = {
  id: string
  created_at: string
  status: string
  input_payload: Record<string, unknown> | null
  output_payload: Record<string, unknown> | null
  error_message: string | null
}

type PreviewPayload = { id: string; fileName: string; mime: string | null }

const FolderPreviewContext = createContext<{
  openPreview: (payload: PreviewPayload) => void
} | null>(null)

export function useClientFolderPreview() {
  const ctx = useContext(FolderPreviewContext)
  if (!ctx) {
    throw new Error("useClientFolderPreview must be used inside ClientDigitalFolder")
  }
  return ctx
}

type SidebarProps = {
  displayName: string
  entityType: string | null
  entityName: string | null
  phone: string | null
  primaryState: string | null
  atAGlance: string
  docCount: number
  returnCount: number
}

export function ClientDigitalFolder({
  clientId,
  adminBase,
  sidebar,
  timeline,
  agentLogicRuns,
  children,
}: {
  clientId: string
  adminBase: string
  sidebar: SidebarProps
  timeline: ClientTimelineEvent[]
  agentLogicRuns: AgentLogicRun[]
  children: React.ReactNode
}) {
  const [tab, setTab] = useState<"activity" | "agent" | "ops">("activity")
  const [preview, setPreview] = useState<PreviewPayload | null>(null)

  const previewApi = useMemo(() => ({ openPreview: setPreview }), [])

  const sortedTimeline = useMemo(() => {
    return [...timeline].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
  }, [timeline])

  function openPreviewFromTimeline(ev: ClientTimelineEvent & { kind: "document" }) {
    setPreview({ id: ev.id, fileName: ev.file_name, mime: ev.mime_type })
  }

  return (
    <FolderPreviewContext.Provider value={previewApi}>
    <div className="flex min-h-[calc(100vh-4rem)] flex-col gap-6 lg:flex-row lg:items-start">
      {/* Left rail — persistent folder context */}
      <aside className="w-full shrink-0 space-y-5 lg:sticky lg:top-6 lg:w-[30%] lg:max-w-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Link
            href={`${adminBase}/clients`}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All clients
          </Link>
          <span className="text-slate-300">·</span>
          <Link href={`${adminBase}/dashboard`} className="hover:text-slate-900">
            Dashboard
          </Link>
        </div>

        <div className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-sm font-semibold text-white">
              {(sidebar.displayName ?? "?")[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">{sidebar.displayName}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                {sidebar.entityType ? (
                  <span className="inline-flex items-center gap-1 capitalize">
                    {sidebar.entityType === "individual" ? (
                      <User className="h-3 w-3" />
                    ) : (
                      <Building2 className="h-3 w-3" />
                    )}
                    {sidebar.entityType.replaceAll("_", " ")}
                  </span>
                ) : null}
                {sidebar.entityName ? <span className="truncate">{sidebar.entityName}</span> : null}
                {sidebar.primaryState ? (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                    {sidebar.primaryState}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs">
            <div className="flex items-start gap-2 text-slate-600">
              <Hash className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <div>
                <p className="font-medium text-slate-700">SSN / EIN</p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                  Not stored in portal · <span className="select-none">••••••••</span>
                </p>
                <p className="mt-1 text-[10px] text-slate-400">Confirm in CRM, organizer, or source docs.</p>
              </div>
            </div>
            {sidebar.phone ? (
              <a href={`tel:${sidebar.phone.replace(/\D/g, "")}`} className="flex items-center gap-2 text-slate-700 hover:text-slate-900">
                <span className="font-medium">Phone</span>
                <span className="font-mono tabular-nums">{sidebar.phone}</span>
              </a>
            ) : null}
          </div>

          <div className="mt-4 rounded-lg border border-amber-500/15 bg-amber-50/50 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-900/80">At a glance</p>
            <p className="mt-1 text-xs leading-relaxed text-amber-950/90">{sidebar.atAGlance}</p>
          </div>

          <div className="mt-3 flex gap-4 text-[11px] text-slate-500 tabular-nums">
            <span>{sidebar.docCount} docs</span>
            <span>{sidebar.returnCount} returns</span>
          </div>
        </div>
      </aside>

      {/* Right — execution surface */}
      <div className="min-w-0 flex-1 space-y-4 lg:w-[70%]">
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200/90 bg-white p-1 shadow-sm">
          {(
            [
              ["activity", "Activity"],
              ["agent", "Agent logic"],
              ["ops", "Operations"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                tab === id ? "bg-[#0F172A] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "activity" ? (
          <div className="rounded-xl border border-[#F3F4F6] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
            <div className="border-b border-[#F3F4F6] px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Activity feed</h2>
              <p className="text-xs text-slate-500">Documents, messages, and agent runs — newest first.</p>
            </div>
            <ul className="divide-y divide-[#F3F4F6]">
              {sortedTimeline.length === 0 ? (
                <li className="px-4 py-10 text-center text-sm text-slate-500">No activity yet.</li>
              ) : (
                sortedTimeline.map((ev) => {
                  if (ev.kind === "document") {
                    return (
                      <li key={`d-${ev.id}`} className="flex gap-3 px-4 py-3 transition-colors hover:bg-[#F9FAFB]">
                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => openPreviewFromTimeline(ev)}
                            className="text-left text-sm font-medium text-slate-900 hover:underline"
                          >
                            {ev.file_name}
                          </button>
                          <p className="text-xs text-slate-500">{ev.subtitle}</p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-wide text-slate-400">
                            Scan: {ev.scan_status}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                          {new Date(ev.at).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                      </li>
                    )
                  }
                  if (ev.kind === "message") {
                    return (
                      <li key={`m-${ev.id}`} className="flex gap-3 px-4 py-3 transition-colors hover:bg-[#F9FAFB]">
                        <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-700">
                            Message · {ev.sender_role === "client" ? "Client" : "Staff"}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{ev.body}</p>
                        </div>
                        <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                          {new Date(ev.at).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                      </li>
                    )
                  }
                  return (
                    <li key={`a-${ev.id}`} className="flex gap-3 px-4 py-3 transition-colors hover:bg-[#F9FAFB]">
                      <Bot className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900">{ev.goal}</p>
                        <p className="text-xs text-slate-500">Agent run · {ev.status}</p>
                        <Link
                          href={`${adminBase}/clients/${clientId}/runs/${ev.id}`}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900"
                        >
                          View reasoning trail
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </div>
                      <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                        {new Date(ev.at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                    </li>
                  )
                })
              )}
            </ul>
          </div>
        ) : null}

        {tab === "agent" ? (
          <div className="space-y-2">
            <p className="text-xs text-slate-500">
              Raw payloads as returned by automation — use when you need to see exactly what the model produced.
            </p>
            <AgentLogicTerminal runs={agentLogicRuns} />
          </div>
        ) : null}

        {tab === "ops" ? <div className="space-y-6">{children}</div> : null}
      </div>

      <DocumentPreviewDrawer
        open={!!preview}
        onOpenChange={(o) => !o && setPreview(null)}
        documentId={preview?.id ?? null}
        clientId={clientId}
        fileName={preview?.fileName ?? null}
        mimeType={preview?.mime ?? null}
      />
    </div>
    </FolderPreviewContext.Provider>
  )
}
