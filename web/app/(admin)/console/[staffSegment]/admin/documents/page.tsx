import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { AdminPageHeader, AdminStatCard } from "@/components/admin/admin-page-shell"
import { staffAdminPage } from "@/lib/staff-console-path"
import { updateDocumentScanStatus } from "@/app/(admin)/console/[staffSegment]/admin/clients/[clientId]/document-actions"
import { DocumentDownloadButton } from "@/components/admin/document-download-button"
import { FileText, ShieldCheck, TriangleAlert, FolderOpen } from "lucide-react"

export const metadata = { title: "Documents | Staff Dashboard" }

export default async function AdminDocumentsPage() {
  const supabase = await createClient()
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
      <section className="rounded-2xl border bg-white shadow-sm overflow-hidden">
        <div className="divide-y">
          {docs.length === 0 ? (
            <p className="px-4 py-8 text-sm text-muted-foreground">No documents uploaded yet.</p>
          ) : (
            docs.map((doc) => {
              const clientLabel = entityByClient[doc.client_id]?.trim() || "Client"
              return (
                <div key={doc.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{doc.file_name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {clientLabel} ·{" "}
                      {new Date(doc.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={updateDocumentScanStatus} className="flex items-center gap-1">
                      <input type="hidden" name="documentId" value={doc.id} />
                      <input type="hidden" name="clientId" value={doc.client_id} />
                      <label htmlFor={`doc-scan-${doc.id}`} className="sr-only">
                        Scan status
                      </label>
                      <select
                        id={`doc-scan-${doc.id}`}
                        name="scanStatus"
                        defaultValue={doc.scan_status}
                        onChange={(e) => (e.target.form as HTMLFormElement).requestSubmit()}
                        className="rounded-md border border-border bg-white px-2 py-1.5 text-xs font-medium"
                      >
                        <option value="pending">Processing</option>
                        <option value="clean">Received</option>
                        <option value="flagged">Review needed</option>
                      </select>
                    </form>
                    <DocumentDownloadButton documentId={doc.id} clientId={doc.client_id} fileName={doc.file_name} />
                    <Link
                      href={staffAdminPage(`/clients/${doc.client_id}`)}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold text-foreground hover:border-gold hover:text-gold"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Folder
                    </Link>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>
    </div>
  )
}
