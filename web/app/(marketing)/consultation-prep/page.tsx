"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { MarketingPageHeader } from "@/components/marketing/page-shell"

const schema = z.object({
  full_name: z.string().trim().max(120).optional(),
  email: z.string().trim().email(),
  goals: z.string().trim().min(12, "Please share a bit more detail (at least a few sentences).").max(8000),
  website: z.literal("").optional(),
})

type FormValues = z.infer<typeof schema>

export default function ConsultationPrepPage() {
  const [state, setState] = useState<"idle" | "submitting" | "done" | "error">("idle")
  const [message, setMessage] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    setState("submitting")
    setMessage(null)
    try {
      const res = await fetch("/api/consultation-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: values.full_name?.trim() || undefined,
          email: values.email.trim(),
          goals: values.goals.trim(),
          website: values.website ?? "",
        }),
      })
      const body = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok || !body.ok) {
        setState("error")
        setMessage(body.error ?? "Could not save. Please try again.")
        return
      }
      setState("done")
      reset()
    } catch {
      setState("error")
      setMessage("Network error. Please try again.")
    }
  }

  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-2xl px-4">
        <MarketingPageHeader
          title="Pre-call questionnaire"
          description="Help us prepare for your consultation. Nothing here replaces secure document upload in the portal."
          badge="Before we meet"
        />

        {state === "done" ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-sm text-emerald-900">
            Thank you — your responses are saved. We will review them before your appointment.
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4 rounded-2xl border bg-white p-6 shadow-sm">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">Name (optional)</label>
              <input
                {...register("full_name")}
                className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
                autoComplete="name"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">Email</label>
              <input
                {...register("email")}
                type="email"
                required
                className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
                autoComplete="email"
              />
              {errors.email ? <p className="mt-1 text-xs text-destructive">{errors.email.message}</p> : null}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                What should we focus on?
              </label>
              <textarea
                {...register("goals")}
                rows={6}
                className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
                placeholder="Tax year, entity type, major life changes, notices from the IRS, and any deadlines you are working against."
              />
              {errors.goals ? <p className="mt-1 text-xs text-destructive">{errors.goals.message}</p> : null}
            </div>
            <label className="hidden">
              Website
              <input {...register("website")} tabIndex={-1} autoComplete="off" />
            </label>
            <button
              type="submit"
              disabled={state === "submitting"}
              className="inline-flex h-11 w-full items-center justify-center rounded-md bg-gold px-4 text-sm font-semibold text-white hover:bg-gold-light disabled:opacity-70"
            >
              {state === "submitting" ? "Sending…" : "Submit questionnaire"}
            </button>
            {message ? <p className="text-center text-xs text-destructive">{message}</p> : null}
          </form>
        )}
      </div>
    </div>
  )
}
