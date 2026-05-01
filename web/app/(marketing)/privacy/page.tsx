import { ShieldCheck } from "lucide-react"
import { MarketingPageHeader } from "@/components/marketing/page-shell"

export const metadata = { title: "Privacy Policy | Rick Accounting" }

export default function PrivacyPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-4xl px-4 space-y-5">
        <MarketingPageHeader
          title="Privacy Policy"
          description="Rick Accounting handles personal and tax-related information with strict confidentiality and secure access controls."
          badge="Data Protection"
        />
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Analytics &amp; advertising</h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            On public marketing pages we may offer optional measurement (for example Google Analytics or Meta Pixel)
            to understand campaign performance. Tags load only after you accept through the on-site banner, and only
            when our team has configured those tools. You can change your mind anytime by clearing site cookies for
            this domain.
          </p>
        </section>

        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Key principles</h2>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/20 px-3 py-1.5 text-xs font-medium text-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-gold" /> Secure portal workflow required for sensitive documents
          </p>
          <ul className="mt-2 list-disc list-inside text-sm text-muted-foreground space-y-1">
            <li>Least-privilege access for staff and admin accounts</li>
            <li>Encrypted data transfer and secure storage practices</li>
            <li>No routine tax document exchange via regular email attachments</li>
          </ul>
        </section>
      </div>
    </div>
  )
}

