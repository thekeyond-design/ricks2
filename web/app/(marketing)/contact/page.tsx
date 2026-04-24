import Link from "next/link"
import { MapPin, Phone, Mail, Calendar, ArrowRight, Monitor, Building2 } from "lucide-react"
import { MarketingPageHeader, MarketingInfoCard } from "@/components/marketing/page-shell"
import { ContactScheduleScroll } from "@/components/marketing/contact-schedule-scroll"

export const metadata = { title: "Contact | Rick Accounting" }

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string }>
}) {
  const sp = await searchParams
  const focusSchedule = sp.focus === "schedule"

  return (
    <div className="bg-background py-16">
      <ContactScheduleScroll focusSchedule={focusSchedule} />
      <div className="container mx-auto max-w-5xl space-y-8 px-4">
        <MarketingPageHeader
          title="Contact Us"
          description="Reach the office for questions, or start securely online. We do not accept tax documents by regular email."
          badge="Thomasville, NC"
        />

        <section className="grid gap-4 md:grid-cols-3">
          <MarketingInfoCard icon={MapPin} title="Office" description="114 National Highway, Thomasville, NC 27360" />
          <MarketingInfoCard
            icon={Phone}
            title="Phone"
            description="Call during business hours for scheduling and general questions."
          />
          <MarketingInfoCard
            icon={Mail}
            title="Email"
            description="Use the client portal for sensitive documents. General inquiries only by email."
          />
        </section>

        <section id="quote" className="scroll-mt-24 rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Next steps</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            New clients can create a secure account and upload documents in minutes.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/get-started"
              className="inline-flex h-11 items-center justify-center gap-1 rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
            >
              Get started <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="#schedule"
              className="inline-flex h-11 items-center justify-center gap-1 rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
            >
              <Calendar className="h-4 w-4" /> Schedule
            </Link>
            <Link
              href="/portal/dashboard"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-navy/20 px-4 text-sm font-semibold text-navy hover:bg-navy hover:text-white"
            >
              Client portal
            </Link>
          </div>
        </section>

        <section
          id="schedule"
          className="scroll-mt-24 space-y-6 rounded-2xl border bg-white p-6 shadow-sm"
          aria-labelledby="schedule-heading"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gold">Flexible support</p>
            <h2 id="schedule-heading" className="mt-1 text-xl font-bold text-navy">
              Schedule an appointment
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Pick a meeting style that fits your schedule and comfort level.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <MarketingInfoCard icon={Phone} title="Phone Call" description="Quick check-ins and document clarifications." />
            <MarketingInfoCard
              icon={Monitor}
              title="Virtual Meeting"
              description="Screen-share for remote review and walkthroughs."
            />
            <MarketingInfoCard
              icon={Building2}
              title="In-Office Visit"
              description="Meet with us in Thomasville for hands-on support."
            />
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-5">
            <h3 className="text-base font-semibold text-foreground">Ready to book?</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Existing clients can book directly inside the portal scheduling page.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/portal/schedule"
                className="inline-flex h-11 items-center justify-center gap-1 rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
              >
                Open secure scheduler <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/get-started"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
              >
                New client start here
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
