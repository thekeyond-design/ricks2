import type { NextConfig } from "next"

function serverActionAllowedOrigins(): string[] {
  const hosts = new Set<string>(["localhost:3000"])
  const add = (raw: string | undefined) => {
    const v = raw?.trim()
    if (!v) return
    try {
      const url = v.startsWith("http") ? v : `https://${v}`
      hosts.add(new URL(url).host)
    } catch {
      /* ignore invalid URL */
    }
  }
  add(process.env.NEXT_PUBLIC_SITE_URL)
  add(process.env.VERCEL_URL)
  return [...hosts]
}

const securityHeadersBase = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
]

/** HSTS only in production builds — avoids pinning localhost during dev. */
const securityHeaders =
  process.env.NODE_ENV === "production"
    ? [
        ...securityHeadersBase,
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains",
        },
      ]
    : securityHeadersBase

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: serverActionAllowedOrigins(),
      bodySizeLimit: "16mb",
    },
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }]
  },
  async redirects() {
    return [
      {
        source: "/schedule",
        destination: "/contact?focus=schedule",
        permanent: true,
      },
    ]
  },
}

export default nextConfig
