import { Clock, ShieldCheck, MapPin, FileText, Lightbulb, Smartphone } from "lucide-react"
import type { LucideIcon } from "lucide-react"

const differentiators: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Clock,
    title: "Since 1994 — not since 2020.",
    description:
      "We've filed returns through dot-com crashes, housing crises, COVID, and every tax law change in between. That experience doesn't come from a software subscription.",
  },
  {
    icon: ShieldCheck,
    title: "Your documents never travel by email.",
    description:
      "Every file you share with us goes through an encrypted portal. No attachments, no forwarding, no wondering where your W-2 ended up. The IRS and FTC both require this — we've required it longer.",
  },
  {
    icon: MapPin,
    title: "A real office. A real person.",
    description:
      "114 National Highway, Thomasville, NC. Walk in, call us, or handle everything remotely — your choice every time. You're never just a ticket number.",
  },
  {
    icon: FileText,
    title: "We know your file year after year.",
    description:
      "When you've been a client for three years, we remember the rental property you added, the business you started, the retirement distribution that caught you off guard. Context matters.",
  },
  {
    icon: Lightbulb,
    title: "Tax planning is part of every return.",
    description:
      "We don't just file what happened — we look at what's coming. Estimated payments, retirement contributions, entity structure, vehicle use — saving you money before the year closes.",
  },
  {
    icon: Smartphone,
    title: "Works the way you work.",
    description:
      "Snap photos of your documents on your phone. Upload from your laptop. Drop off at the office. Check your return status from anywhere. We built the workflow around your life, not ours.",
  },
]

export function WhyRicks() {
  return (
    <section className="py-20 bg-navy">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mb-14 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-gold mb-3">
            Why Rick Accounting
          </p>
          <h2 className="font-display text-4xl sm:text-5xl text-white leading-tight mb-4">
            What thirty years<br />
            <em className="text-gold">actually looks like.</em>
          </h2>
          <p className="text-white/60 text-lg leading-relaxed">
            A lot of firms say they care. Here's what we do differently — specifically.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {differentiators.map((d) => (
            <div
              key={d.title}
              className="rounded-2xl border border-white/10 bg-white/5 p-7 hover:bg-white/8 hover:border-gold/30 transition-all duration-200"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold/15 mb-4">
                <d.icon className="w-5 h-5 text-gold" />
              </div>
              <h3 className="font-semibold text-white text-base mb-3 leading-snug">{d.title}</h3>
              <p className="text-sm text-white/60 leading-relaxed">{d.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-white/10 pt-12">
          {[
            { value: "30+",  label: "Years in business" },
            { value: "100%", label: "Secure document handling" },
            { value: "3",    label: "Service channels" },
            { value: "0",    label: "Tax documents by email" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="font-display text-4xl text-gold mb-1">{stat.value}</p>
              <p className="text-xs text-white/50 font-medium uppercase tracking-wide">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
