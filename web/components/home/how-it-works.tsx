const steps = [
  {
    icon: "🧭",
    title: "Choose your service",
    description:
      "Tell us whether you need individual tax, business services, bookkeeping, or payroll. We route you to the right checklist — no sorting it out yourself.",
  },
  {
    icon: "🔒",
    title: "Create your secure account",
    description:
      "Set up your portal in 2 minutes. Your documents stay encrypted and never travel by email — full stop.",
  },
  {
    icon: "📱",
    title: "Upload your documents",
    description:
      "Photograph from your phone, drag and drop from your desktop, or hand us your folder in the office. We send a receipt for every file.",
  },
  {
    icon: "✅",
    title: "We handle the rest",
    description:
      "You watch your status move from 'In Review' to 'Ready to Sign' to 'Filed' — without a single unanswered question about where things stand.",
  },
]

export function HowItWorks() {
  return (
    <section className="py-20 bg-secondary/35">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mb-14 text-center max-w-2xl mx-auto">
          <p className="text-sm font-semibold uppercase tracking-widest text-gold mb-3">
            The Process
          </p>
          <h2 className="font-display text-4xl sm:text-5xl text-navy leading-tight mb-4">
            From phone to filed.<br />
            <em>Simpler than you think.</em>
          </h2>
          <p className="text-foreground/60 text-lg leading-relaxed">
            No paper shuffling. No wondering who has your documents.
            No surprises — just a clean workflow from start to finish.
          </p>
        </div>

        <div className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div aria-hidden="true" className="hidden lg:block absolute top-10 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-transparent via-border to-transparent" />

          {steps.map((step, i) => (
            <div
              key={step.title}
              className="relative flex flex-col items-center rounded-2xl border border-border bg-white p-7 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/30 hover:shadow-md"
            >
              <div className="relative mb-5">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-navy text-2xl shadow-inner">
                  {step.icon}
                </div>
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-gold text-[10px] font-bold text-white">
                  {i + 1}
                </span>
              </div>

              <h3 className="font-semibold text-navy text-base mb-2 leading-snug">{step.title}</h3>
              <p className="text-sm text-foreground/60 leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <a
            href="/get-started"
            className="inline-flex h-12 items-center gap-2 rounded-md bg-gold px-8 text-sm font-semibold text-white shadow-sm hover:bg-gold-light transition-colors"
          >
            Start the process
          </a>
        </div>
      </div>
    </section>
  )
}
