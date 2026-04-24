import { Building2, MapPin, Wifi, Lock, FileText, BookOpen, CalendarDays } from "lucide-react"

const signals = [
  { icon: Building2, text: "Established 1994" },
  { icon: MapPin,    text: "114 National Hwy, Thomasville NC" },
  { icon: Wifi,      text: "Local & Remote Clients" },
  { icon: Lock,      text: "Secure Document Portal" },
  { icon: FileText,  text: "Drake-Powered Tax Prep" },
  { icon: BookOpen,  text: "QuickBooks Bookkeeping" },
]

export function TrustStrip({ filingLine }: { filingLine?: string }) {
  return (
    <div className="border-y border-navy/20 bg-gradient-to-r from-navy via-navy-light/95 to-navy py-4 overflow-hidden">
      <div className="container mx-auto max-w-6xl px-4 space-y-3">
        {filingLine ? (
          <p className="flex items-start justify-center gap-2 text-center text-xs text-white/85 sm:text-sm">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
            <span className="max-w-4xl leading-relaxed">{filingLine}</span>
          </p>
        ) : null}
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-2">
          {signals.map((s, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-white/80 font-medium whitespace-nowrap">
              <s.icon className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
              <span>{s.text}</span>
              {i < signals.length - 1 && (
                <span aria-hidden="true" className="hidden sm:inline text-white/30 ml-4">
                  ·
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
