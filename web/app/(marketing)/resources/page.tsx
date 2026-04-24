import Link from "next/link"
import { FileText, CalendarClock, ShieldCheck, Download } from "lucide-react"
import { MarketingPageHeader } from "@/components/marketing/page-shell"

export const metadata = { title: "Resources | Rick Accounting" }

const downloads = [
  {
    title: "New client checklist",
    desc: "What to gather before your first tax prep appointment.",
    href: "/downloads/new-client-checklist.txt",
    fileLabel: "new-client-checklist.txt",
  },
  {
    title: "Business records checklist",
    desc: "Key monthly documents to keep your books accurate.",
    href: "/downloads/business-records-checklist.txt",
    fileLabel: "business-records-checklist.txt",
  },
  {
    title: "Tax season timeline",
    desc: "General windows for uploads, review, and filing — reference only.",
    href: "/downloads/tax-season-timeline.txt",
    fileLabel: "tax-season-timeline.txt",
  },
]

export default function ResourcesPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-5xl px-4 space-y-6">
        <MarketingPageHeader
          title="Resource Center"
          description="Downloadable checklists and timelines. Prefer the portal for anything with account numbers or tax IDs."
          badge="Client Education Hub"
        />

        <section className="grid gap-4 md:grid-cols-3">
          {downloads.map((item) => (
            <article
              key={item.href}
              className="flex flex-col rounded-2xl border border-border bg-white p-5 shadow-sm"
            >
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gold-pale text-navy">
                <FileText className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-navy">{item.title}</h2>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">{item.desc}</p>
              <a
                href={item.href}
                download={item.fileLabel}
                className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
              >
                <Download className="h-4 w-4" />
                Download
              </a>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-gold" /> Security reminder
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Upload documents through the secure portal, not regular email. These files are plain checklists only — no
            personal data.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/portal/upload"
              className="inline-flex h-11 items-center rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90"
            >
              Secure upload
            </Link>
            <Link
              href="/contact#schedule"
              className="inline-flex h-11 items-center gap-1 rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
            >
              <CalendarClock className="h-4 w-4" /> Schedule help
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
