import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ensureClientRecord } from "@/lib/portal/ensure-client"
import { PortalAccountMissing } from "@/components/portal/portal-account-missing"
import { UploadZone } from "@/components/portal/upload-zone"
import { QuickScanUploader } from "@/components/portal/quick-scan-uploader"
import { UploadConsentGate } from "@/components/portal/upload-consent-gate"
import { hasUploadConsentAccepted } from "./actions"
import { FileText, ShieldCheck, Smartphone, Clock3 } from "lucide-react"

export const metadata = { title: "Upload Documents | Rick Accounting" }

export default async function UploadPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const clientId = await ensureClientRecord(user.id)
  if (!clientId) {
    return (
      <div className="py-12">
        <PortalAccountMissing />
      </div>
    )
  }

  const consentState = await hasUploadConsentAccepted()
  const uploadConsentOk = consentState.ok && consentState.accepted

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-navy/10 bg-gradient-to-br from-navy to-navy-dark px-6 py-6 text-white shadow-lg">
        <h1 className="text-2xl font-bold">Secure Document Upload</h1>
        <p className="mt-1 text-sm text-white/80">
          Upload your tax files safely from phone or desktop. Our team is notified instantly.
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <p className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium">
            <ShieldCheck className="h-3.5 w-3.5" /> Encrypted transfer
          </p>
          <p className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium">
            <Smartphone className="h-3.5 w-3.5" /> Mobile camera friendly
          </p>
          <p className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium">
            <Clock3 className="h-3.5 w-3.5" /> Live processing updates
          </p>
        </div>
      </section>

      <div className="rounded-2xl border bg-white p-6 shadow-sm">
        <UploadConsentGate initialAccepted={uploadConsentOk}>
          <QuickScanUploader userId={user.id} />
          <div className="my-5 border-t border-border" />
          <UploadZone userId={user.id} />
        </UploadConsentGate>
      </div>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-muted/20 p-5">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <FileText className="h-3.5 w-3.5" /> Core files to upload
          </p>
          <ul className="list-disc list-inside space-y-1 text-xs text-muted-foreground">
            <li>W-2s from all employers</li>
            <li>1099s (freelance, interest, dividends, retirement)</li>
            <li>Prior year tax return (if new client)</li>
            <li>Mortgage interest statement (Form 1098)</li>
            <li>Student loan interest statement</li>
            <li>Any IRS letters or notices</li>
            <li>Business income/expense records (if self-employed)</li>
          </ul>
        </div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-foreground">Upload tips</p>
          <ul className="mt-2 space-y-2 text-xs text-muted-foreground">
            <li>Use clear photos with all page corners visible.</li>
            <li>Choose a category (General, Tax, Bookkeeping, or Advisory) for each file before uploading.</li>
            <li>One file per document type helps faster review.</li>
            <li>PDF format is best for multi-page statements.</li>
            <li>For IDs, use the camera scan button above instead of typing numbers.</li>
            <li>Do not send tax documents through regular email.</li>
          </ul>
        </div>
      </section>
    </div>
  )
}
