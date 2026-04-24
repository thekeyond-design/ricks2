import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { CalendarCheck2, Monitor, Phone, Building2 } from "lucide-react"

export const metadata = { title: "Schedule | Rick Accounting" }

export default async function PortalSchedulePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const calUsername = process.env.NEXT_PUBLIC_CALCOM_USERNAME || "ricks-accounting"
  const calUrl = `https://cal.com/${calUsername}`

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-navy/10 bg-gradient-to-br from-navy to-navy-dark px-6 py-6 text-white shadow-lg">
        <h1 className="text-2xl font-bold">Book an Appointment</h1>
        <p className="mt-1 text-sm text-white/80">
          Choose a meeting type that works best for you: phone, virtual, or in-office.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <ModeCard icon={Phone} title="Phone Call" desc="Quick tax questions and updates." />
        <ModeCard icon={Monitor} title="Virtual Meeting" desc="Screen-share for document walkthroughs." />
        <ModeCard icon={Building2} title="In-Office Visit" desc="Meet in person at our Thomasville office." />
      </section>

      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <CalendarCheck2 className="h-4 w-4 text-gold" />
          <h2 className="text-sm font-semibold text-foreground">Live scheduling</h2>
        </div>
        <div className="overflow-hidden rounded-xl border">
          <iframe
            title="Schedule with Rick Accounting"
            src={calUrl}
            className="h-[760px] w-full bg-white"
            loading="lazy"
          />
        </div>
      </section>
    </div>
  )
}

function ModeCard({
  icon: Icon,
  title,
  desc,
}: {
  icon: typeof Phone
  title: string
  desc: string
}) {
  return (
    <article className="rounded-2xl border bg-white p-4 shadow-sm">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gold-pale text-navy">
        <Icon className="h-4 w-4" />
      </span>
      <h3 className="mt-2 text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
    </article>
  )
}

