import { MarketingPageHeader } from "@/components/marketing/page-shell"

export const metadata = { title: "Terms of Use | Rick Accounting" }

export default function TermsPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-4xl px-4 space-y-5">
        <MarketingPageHeader
          title="Terms of Use"
          description="By using this website and secure portal, you agree to provide accurate information and use the platform for lawful financial and tax workflow purposes."
          badge="Usage Agreement"
        />
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Important notes</h2>
          <ul className="mt-2 list-disc list-inside text-sm text-muted-foreground space-y-1">
            <li>Portal content is for workflow and communication support</li>
            <li>Deadlines and filing outcomes depend on timely, complete submissions</li>
            <li>Secure portal should be used for sensitive document exchange</li>
          </ul>
        </section>
      </div>
    </div>
  )
}

