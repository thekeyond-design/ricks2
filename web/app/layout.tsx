import type { Metadata } from "next"
import { Inter, DM_Serif_Display } from "next/font/google"
import "./globals.css"

const inter = Inter({
  variable: "--inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
})

const dmSerif = DM_Serif_Display({
  variable: "--dm-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://ricksaccounting.com"),
  title: {
    default: "Rick Accounting Inc. | Tax Preparation & Bookkeeping | Thomasville, NC",
    template: "%s | Rick Accounting Inc.",
  },
  description:
    "Trusted tax preparation, bookkeeping, payroll, and advisory services in Thomasville, NC since 1994. Serving local and remote clients with a secure, paperless workflow.",
  keywords: [
    "tax preparation Thomasville NC",
    "tax preparer Thomasville",
    "bookkeeping Thomasville",
    "payroll services Thomasville NC",
    "small business tax help",
    "virtual tax preparation NC",
    "tax advisor Thomasville NC",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Rick Accounting Inc.",
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${dmSerif.variable}`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  )
}
