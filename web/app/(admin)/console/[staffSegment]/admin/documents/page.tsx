import Link from "next/link"
import { createAdminClient } from "@/lib/supabase/admin"
import { AdminPageHeader, AdminStatCard } from "@/components/admin/admin-page-shell"
import { staffAdminPage } from "@/lib/staff-console-path"
import { updateDocumentScanStatus } from "@/app/(admin)/console/[staffSegment]/admin/clients/[clientId]/document-actions"
import { DocumentDownloadButton } from "@/components/admin/document-download-button"
import { FileText, ShieldCheck, TriangleAlert, FolderOpen } from "lucide-react"
import { EmptyWorkspaceState } from "@/components/admin/empty-workspace-state"
import { AutoSubmitSelect } from "@/components/admin/auto-submit-select"
import { ActorAvatar, StatusDotLabel, Tabular } from "@/components/admin/table-ui"

export const metadata = { title: "Documents | Staff Dashboard" }

const SCAN_META: Record<
  "pending" | "clean" | "flagged",
  { dot: string; soft: string; text: string; label: string }
> = {
  pending: { dot: "bg-sky-500", soft: "bg-sky-500/10", text: "text-sky-950/90", label: "Processing" },
  clean:   { dot: "bg-emerald-600", soft: "bg-emerald-600/10", text: "text-emerald-950/90", label: "Received" },
  flagged: { dot: "bg-amber-600", soft: "bg-amber-500/12", text: "text-amber-950/90", label: "Review needed" },
}

export default async function AdminDocumentsPage() {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from("documents")
    .select("id, client_id, file_name, file_path, scan_status, created_at")
    .order("created_at", { ascending: false })
    .limit(80)

  type Row = {
    id: string
    client_id: string
    file_name: string
    file_path: string
    scan_status: "pending" | "clean" | "flagged"
    created_at: string
  }

  const docs = (data ?? []) as Row[]

  const clientIds = [...new Set(docs.map((d) => d.client_id))]
  const { data: clientRows } =
    clientIds.length > 0
      ? await supabase.from("clients").select("id, entity_name").in("id", clientIds)
      : { data: [] as { id: string; entity_name: string | null }[] }

  const entityByClient = Object.fromEntries((clientRows ?? []).map((c) => [c.id, c.entity_name]))
  const docsByClient = docs.reduce<Record<string, Row[]>>((acc, doc) => {
    if (!acc[doc.client_id]) acc[doc.client_id] = []
    acc[doc.client_id].push(doc)
    return acc
  }, {})
  const groupedClients = Object.entries(docsByClient)
    .map(([clientId, list]) => ({
      clientId,
      clientLabel: entityByClient[clientId]?.trim() || "Client",
      docs: list,
    }))
    .sort((a, b) => b.docs.length - a.docs.length)

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Document Activity"
        description="Recent uploads across clients. Update scan status, open the client folder, or download securely."
        badge="Secure Intake Monitoring"
      />
      <section className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard icon={FileText} label="Recent uploads" value={docs.length} />
        <AdminStatCard icon={ShieldCheck} label="Clean scans" value={docs.filter((d) => d.scan_status === "clean").length} />
        <AdminStatCard icon={TriangleAlert} label="Flagged scans" value={docs.filter((d) => d.scan_status === "flagged").length} />
      </section>
      {docs.length === 0 ? (
        <EmptyWorkspaceState
          icon={FolderOpen}
          title="No documents uploaded yet"
          subtitle="Secure uploads will populate here once clients begin sharing tax files through the portal."
        />
      ) : (
        <div className="space-y-4">
          {groupedClients.map((group) => (
            <section key={group.clientId} className="overflow-hidden rounded-xl border border-[#F3F4F6] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
              <div className="flex items-center justify-between border-b border-[#F3F4F6] bg-slate-50/80 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">{group.clientLabel}</p>
                <p className="text-xs font-medium text-slate-500 tabular-nums">{group.docs.length} document(s)</p>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#F3F4F6] bg-white">
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">File</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Uploaded</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Scan</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Handled by</th>
                    <th className="px-6 py-3 w-[7.5rem]" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {group.docs.map((doc) => {
                    const meta = SCAN_META[doc.scan_status] ?? SCAN_META.pending
                    const handler =
                      doc.scan_status === "flagged"
                        ? ({ variant: "human" as const, label: "Staff review" })
                        : ({ variant: "agent" as const, label: "Intake pipeline" })

                    return (
                      <tr
                        key={doc.id}
                        className="group border-b border-[#F3F4F6] transition-[background-color] duration-200 ease-in-out last:border-b-0 hover:bg-[#F9FAFB]"
                      >
                        <td className="px-6 py-5 align-top">
                          <p className="max-w-[min(28rem,45vw)] truncate font-medium text-[#111827]">{doc.file_name}</p>
                          <p className="mt-0.5 text-xs text-[#6B7280]">
                            ID <Tabular className="text-[#6B7280]">{doc.id.slice(0, 8)}…</Tabular>
                          </p>
                        </td>
                        <td className="px-6 py-5 align-top text-xs text-[#6B7280] tabular-nums">
                          {new Date(doc.created_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </td>
                        <td className="px-6 py-5 align-top">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                            <StatusDotLabel
                              dotClassName={meta.dot}
                              softBgClassName={meta.soft}
                              className={meta.text}
                            >
                              {meta.label}
                            </StatusDotLabel>
                            <form action={updateDocumentScanStatus} className="min-w-0">
                              <input type="hidden" name="documentId" value={doc.id} />
                              <input type="hidden" name="clientId" value={doc.client_id} />
                              <label htmlFor={`doc-scan-${doc.id}`} className="sr-only">
                                Scan status
                              </label>
                              <AutoSubmitSelect
                                id={`doc-scan-${doc.id}`}
                                name="scanStatus"
                                defaultValue={doc.scan_status}
                                className="max-w-full cursor-pointer rounded-md border-0 bg-slate-100/80 px-2 py-1.5 text-[11px] font-medium text-slate-800 outline-none ring-1 ring-slate-200/80 transition-shadow focus-visible:ring-2 focus-visible:ring-slate-400"
                              >
                                <option value="pending">Processing</option>
                                <option value="clean">Received</option>
                                <option value="flagged">Review needed</option>
                              </AutoSubmitSelect>
                            </form>
                          </div>
                        </td>
                        <td className="px-6 py-5 align-top">
                          <ActorAvatar variant={handler.variant} label={handler.label} />
                        </td>
                        <td className="px-6 py-5 align-top text-right">
                          <div className="flex justify-end gap-0.5 opacity-0 transition-opacity duration-200 ease-in-out group-hover:opacity-100 focus-within:opacity-100">
                            <DocumentDownloadButton
                              documentId={doc.id}
                              clientId={doc.client_id}
                              fileName={doc.file_name}
                              variant="icon"
                            />
                            <Link
                              href={staffAdminPage(`/clients/${doc.client_id}`)}
                              title="Open client folder"
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                            >
                              <FolderOpen className="h-4 w-4" aria-hidden />
                              <span className="sr-only">Open client folder</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
