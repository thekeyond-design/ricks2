"use client"

import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Loader2, CheckCircle } from "lucide-react"
import { requestPasswordReset } from "./actions"
import { cn } from "@/lib/utils"

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
})
type FormValues = z.infer<typeof schema>

export function ForgotPasswordForm() {
  const [sent, setSent]              = useState(false)
  const [isPending, startTransition] = useTransition()

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  function onSubmit(values: FormValues) {
    startTransition(async () => {
      const fd = new FormData()
      fd.append("email", values.email)
      await requestPasswordReset(fd)
      setSent(true)
    })
  }

  if (sent) {
    return (
      <div className="rounded-xl border border-border bg-muted/30 px-6 py-8 text-center">
        <CheckCircle className="w-8 h-8 text-gold mx-auto mb-3" />
        <p className="font-semibold text-navy mb-1">Reset link sent</p>
        <p className="text-sm text-muted-foreground">
          Check your inbox. If this email is registered, you'll receive a link shortly.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1.5">
          Email address
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          {...register("email")}
          className={cn(
            "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground shadow-sm transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1",
            errors.email ? "border-destructive" : "border-input hover:border-muted-foreground"
          )}
          placeholder="you@example.com"
        />
        {errors.email && (
          <p className="mt-1.5 text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full flex items-center justify-center gap-2 rounded-lg bg-gold py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-gold-light transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isPending ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</>
        ) : (
          "Send reset link"
        )}
      </button>
    </form>
  )
}
