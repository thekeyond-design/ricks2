"use server"

import { randomUUID } from "node:crypto"
import { redirect } from "next/navigation"
import { z } from "zod"
import { createAdminClient } from "@/lib/supabase/admin"
import { getStripeServerClient } from "@/lib/stripe/server"
import { buildDiscoveryRundown, isDiscoveryKey } from "@/lib/discovery-rundown"

const MAX_KEYS = 12
const MIN_DEPOSIT_CENTS = 100

const formSchema = z.object({
  mode: z.enum(["deposit", "consultation"]),
  keys: z.string().trim().min(1),
  agree: z.literal("on"),
})

function parseAmount(mode: "deposit" | "consultation"): number {
  const raw =
    mode === "deposit"
      ? process.env.STRIPE_ONBOARDING_DEPOSIT_CENTS ?? "19900"
      : process.env.STRIPE_CONSULTATION_CENTS ?? "4900"
  const cents = Number.parseInt(raw, 10)
  if (!Number.isFinite(cents) || cents < MIN_DEPOSIT_CENTS) {
    throw new Error(`Invalid ${mode} amount configuration`)
  }
  return cents
}

function parseDiscoveryKeys(raw: string): string[] {
  return raw
    .split(",")
    .map((k) => k.trim())
    .filter((k): k is string => Boolean(k))
    .filter(isDiscoveryKey)
    .slice(0, MAX_KEYS)
}

function checkoutErrorRedirect(keysCsv: string, code: "stripe" | "site" | "server" | "unknown"): never {
  redirect(`/get-started/plan?s=${encodeURIComponent(keysCsv)}&checkout_error=${code}`)
}

export async function beginOnboardingCheckout(formData: FormData) {
  const parsed = formSchema.safeParse({
    mode: formData.get("mode"),
    keys: formData.get("keys"),
    agree: formData.get("agree"),
  })

  if (!parsed.success) {
    redirect("/get-started?notice=invalid_checkout")
  }

  const keysCsv = parsed.data.keys
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (!siteUrl) {
    checkoutErrorRedirect(keysCsv, "site")
  }

  const keys = parseDiscoveryKeys(keysCsv)
  if (keys.length === 0) {
    redirect("/get-started?notice=invalid_checkout")
  }

  const mode = parsed.data.mode
  let sessionUrl: string | null = null

  try {
    const amountCents = parseAmount(mode)
    const rundown = buildDiscoveryRundown(keys)
    const quoteToken = randomUUID()
    const admin = createAdminClient()

    const { error: insertError } = await admin.from("onboarding_quotes").insert({
      quote_token: quoteToken,
      situation_keys: rundown.keys,
      staff_summary: rundown.staffSummary,
      entry_path: mode,
      amount_cents: amountCents,
      currency: "usd",
      status: "checkout_started",
    } as never)

    if (insertError) {
      throw new Error(insertError.message)
    }

    const stripe = getStripeServerClient()
    const label =
      mode === "deposit"
        ? "Client onboarding deposit"
        : "Initial consultation booking"
    const description =
      mode === "deposit"
        ? "Credited toward onboarding/preparation work once you continue to signup."
        : "Lower-cost planning call before full onboarding."

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${siteUrl}/get-started/plan/success?session_id={CHECKOUT_SESSION_ID}&quote=${quoteToken}`,
      cancel_url: `${siteUrl}/get-started/plan?s=${encodeURIComponent(keys.join(","))}`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: amountCents,
            product_data: {
              name: label,
              description,
            },
          },
        },
      ],
      metadata: {
        quote_token: quoteToken,
        entry_path: mode,
        discovery_count: String(keys.length),
      },
    })

    const { error: updateError } = await admin
      .from("onboarding_quotes")
      .update({
        stripe_checkout_session_id: session.id,
      } as never)
      .eq("quote_token", quoteToken)

    if (updateError) {
      throw new Error(updateError.message)
    }

    if (!session.url) {
      throw new Error("Stripe Checkout did not return a URL.")
    }

    sessionUrl = session.url
  } catch (e) {
    const msg = e instanceof Error ? e.message : ""
    if (msg.includes("STRIPE_SECRET_KEY") || msg.includes("Invalid API Key")) {
      checkoutErrorRedirect(keysCsv, "stripe")
    }
    if (msg.includes("Missing Supabase admin")) {
      checkoutErrorRedirect(keysCsv, "server")
    }
    checkoutErrorRedirect(keysCsv, "unknown")
  }

  if (!sessionUrl) {
    checkoutErrorRedirect(keysCsv, "unknown")
  }

  redirect(sessionUrl)
}

