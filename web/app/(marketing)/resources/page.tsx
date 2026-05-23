import Link from "next/link"
import type { ComponentType } from "react"
import { FileText, CalendarClock, ShieldCheck, Download, ExternalLink, Building2, Globe2, Link2 } from "lucide-react"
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

const ncResources = [
  {
    label: "NC Department of Revenue",
    href: "https://www.ncdor.gov/",
    desc: "State filing, payments, and notices for North Carolina taxpayers.",
  },
  {
    label: "NC Secretary of State",
    href: "https://www.sosnc.gov/",
    desc: "Business registration, annual reports, and entity records.",
  },
  {
    label: "NC Department of Commerce",
    href: "https://www.commerce.nc.gov/",
    desc: "Employer support, workforce programs, and business guidance.",
  },
]

const onlineServices = [
  {
    label: "IRS.gov",
    href: "https://www.irs.gov/",
    desc: "Federal tax forms, transcripts, payment plans, and refund tools.",
  },
  {
    label: "ID.me",
    href: "https://www.id.me/",
    desc: "Secure identity verification for IRS and government accounts.",
  },
  {
    label: "Social Security Administration",
    href: "https://www.ssa.gov/",
    desc: "Benefit statements, replacement cards, and account updates.",
  },
]

const generalLinks = [
  {
    label: "IRS Where's My Refund?",
    href: "https://www.irs.gov/refunds",
    desc: "Track current federal refund status.",
  },
  {
    label: "IRS Account Portal",
    href: "https://www.irs.gov/payments/your-online-account",
    desc: "View balances, notices, and payment history online.",
  },
  {
    label: "Federal Trade Commission - Identity Theft",
    href: "https://www.identitytheft.gov/",
    desc: "Official recovery steps if identity theft is suspected.",
  },
]

function ResourceGroup({
  title,
  icon: Icon,
  links,
}: {
  title: string
  icon: ComponentType<{ className?: string }>
  links: { label: string; href: string; desc: string }[]
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5 shadow-sm">
      <p className="inline-flex items-center gap-2 text-sm font-semibold text-navy">
        <Icon className="h-4 w-4 text-gold" />
        {title}
      </p>
      <div className="mt-4 space-y-3">
        {links.map((item) => (
          <a
            key={item.href}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="block rounded-lg border border-border/70 p-3 transition-colors hover:border-gold/60 hover:bg-gold-pale/30"
          >
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy">
              {item.label}
              <ExternalLink className="h-3.5 w-3.5" />
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{item.desc}</p>
          </a>
        ))}
      </div>
    </section>
  )
}

export default function ResourcesPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-5xl px-4 space-y-6">
        <MarketingPageHeader
          title="Resource Center"
          description="Use trusted links for tax and identity services. For anything with account numbers, tax IDs, or sensitive documents, always use the secure portal."
          badge="Client Education Hub"
        />

        <section className="grid gap-4 md:grid-cols-3">
          <ResourceGroup title="NC Local Resources" icon={Building2} links={ncResources} />
          <ResourceGroup title="Online Services" icon={Globe2} links={onlineServices} />
          <ResourceGroup title="General Helpful Links" icon={Link2} links={generalLinks} />
        </section>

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

        <section className="rounded-2xl bg-[#15171d] p-6 text-white shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <p className="text-sm font-semibold">Browse Our Website</p>
              <ul className="mt-3 space-y-2 text-sm text-white/80">
                <li><Link href="/" className="hover:text-white">Home</Link></li>
                <li><Link href="/individual-tax" className="hover:text-white">Tax Preparation</Link></li>
                <li><Link href="/resources" className="hover:text-white">Resources</Link></li>
                <li><Link href="/bookkeeping-payroll" className="hover:text-white">Payroll Services</Link></li>
                <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold">Contact Information</p>
              <div className="mt-3 space-y-2 text-sm text-white/80">
                <p>Phone: <a href="tel:+13368414411" className="font-semibold text-white hover:underline">(336) 841-4411</a></p>
                <p>Fax Line: (336) 841-4134</p>
                <p>Email: <a href="mailto:maryk@northstate.net" className="font-semibold text-white hover:underline">maryk@northstate.net</a></p>
                <p>Address: 1007 E Lexington Ave<br />High Point, NC 27262</p>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold">Office Hours</p>
              <div className="mt-3 space-y-3 text-sm text-white/80">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/60">Non-tax season</p>
                  <p className="mt-1">Mon - Thu: 9:00 am - 4:00 pm</p>
                  <p>Friday: 9:00 am - 1:00 pm</p>
                  <p>Sat - Sun: Closed</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/60">Tax season (Feb 1 - Apr 15)</p>
                  <p className="mt-1">Mon - Thu: 9:00 am - 7:00 pm</p>
                  <p>Friday: 9:00 am - 5:00 pm</p>
                  <p>Saturday: 9:00 am - 2:00 pm</p>
                  <p>Sunday: Closed</p>
                </div>
              </div>
            </div>
          </div>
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
