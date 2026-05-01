import Link from "next/link"
import { Shield } from "lucide-react"

const trustPoints = [
  "Documents encrypted in transit and at rest",
  "No tax files ever sent by email",
  "IRS Publication 4557 security standards",
  "Role-based access — staff see only what they need",
]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[420px_1fr]">

      {/* ── Left panel ── */}
      <div className="hidden lg:flex flex-col justify-between bg-navy px-10 py-12">
        <div>
          <Link href="/" className="flex items-center gap-2.5 mb-12">
            <div className="flex h-9 w-9 items-center justify-center rounded bg-white/10 text-white text-sm font-bold">
              RA
            </div>
            <div className="leading-none">
              <p className="text-sm font-bold text-white">Rick Accounting Inc.</p>
              <p className="text-[11px] text-white/50 tracking-wide mt-0.5">Thomasville, NC · Est. 1994</p>
            </div>
          </Link>

          <h2 className="font-display text-3xl text-white leading-snug mb-4">
            Your financial life,<br />
            <em className="text-gold">handled securely.</em>
          </h2>
          <p className="text-white/60 text-sm leading-relaxed mb-10">
            Upload documents, track your return status, schedule appointments,
            and communicate with our team — all in one place.
          </p>

          <div className="space-y-3">
            {trustPoints.map((point) => (
              <div key={point} className="flex items-start gap-3">
                <Shield className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <p className="text-sm text-white/70">{point}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-white/30">
          © {new Date().getFullYear()} Rick Accounting Inc. · 114 National Highway, Thomasville, NC
        </p>
      </div>

      {/* ── Right panel (dark, matches staff console) ── */}
      <div className="flex min-h-screen flex-col bg-[#0B1120]">
        {/* Mobile logo */}
        <div className="flex items-center gap-2.5 border-b border-slate-800 px-6 pb-4 pt-6 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-white/10 text-xs font-bold text-white">
              RA
            </div>
            <span className="text-sm font-bold text-white">Rick Accounting Inc.</span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">
            {children}
          </div>
        </div>

        <div className="px-6 pb-6 text-center">
          <p className="text-xs text-slate-500">
            Need help?{" "}
            <a href="tel:+1" className="text-slate-300 underline underline-offset-2 hover:text-white">
              Call our office
            </a>
            {" · "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-slate-300">
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
