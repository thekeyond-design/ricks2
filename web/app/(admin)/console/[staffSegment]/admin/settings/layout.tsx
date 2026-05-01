import type { ReactNode } from "react"
import { JetBrains_Mono } from "next/font/google"

const vaultMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-vault-mono",
  weight: ["400", "500"],
})

export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return <div className={vaultMono.variable}>{children}</div>
}
