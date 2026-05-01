/** Sleek geometric marks — unified cool metal tone (no per-topic accent colors). */
function IconSecurityBaseline({ className }: { className?: string }) {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <path
        d="M13 2.5 4 6.25v5.5c0 4.9 3.3 8.65 9 10.75 5.7-2.1 9-5.85 9-10.75v-5.5L13 2.5Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 12.75 12 15.25l4.5-5"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconAccessControl({ className }: { className?: string }) {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <rect
        x="6.5"
        y="11"
        width="13"
        height="11"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <path
        d="M8.5 11V8.25a4.25 4.25 0 0 1 8.5 0V11"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <circle cx="13" cy="16.25" r="1.35" fill="currentColor" />
    </svg>
  )
}

function IconIncidentReadiness({ className }: { className?: string }) {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <path
        d="M13 4.5 20 7.25v4.5c0 5.2-3.1 9.05-7 10.75-3.9-1.7-7-5.55-7-10.75v-4.5L13 4.5Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path d="M13 9.5v5" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
      <circle cx="13" cy="17.25" r="0.9" fill="currentColor" />
    </svg>
  )
}

const iconTone = "text-[#64748B]"

export function SettingsControlStrip() {
  const blocks = [
    {
      Icon: IconSecurityBaseline,
      title: "Security baseline",
      body: "Review core protections before each busy season.",
    },
    {
      Icon: IconAccessControl,
      title: "Access control",
      body: "Keep role permissions aligned with least privilege.",
    },
    {
      Icon: IconIncidentReadiness,
      title: "Incident readiness",
      body: "Keep response contacts and SOP paths current.",
    },
  ] as const

  return (
    <section className="flex flex-col divide-y divide-[#E5E7EB] sm:flex-row sm:divide-x sm:divide-y-0">
      {blocks.map(({ Icon, title, body }) => (
        <div key={title} className="flex flex-1 flex-col gap-2 py-5 sm:px-6 sm:py-4 sm:first:pl-0 sm:last:pr-0">
          <Icon className={iconTone} />
          <p className="text-[13px] font-semibold tracking-tight text-slate-900">{title}</p>
          <p className="text-[11px] leading-relaxed text-slate-500/90">{body}</p>
        </div>
      ))}
    </section>
  )
}
