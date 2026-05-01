"use client"

import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Eye, EyeOff, Loader2, Check, X } from "lucide-react"
import { signUp } from "./actions"
import { cn } from "@/lib/utils"

const passwordRules = [
  { key: "length",    label: "At least 8 characters",    test: (v: string) => v.length >= 8 },
  { key: "uppercase", label: "One uppercase letter",      test: (v: string) => /[A-Z]/.test(v) },
  { key: "number",    label: "One number",                test: (v: string) => /[0-9]/.test(v) },
  { key: "special",   label: "One special character",     test: (v: string) => /[^A-Za-z0-9]/.test(v) },
]

const schema = z.object({
  full_name: z.string().min(2, "Enter your full name"),
  email:     z.string().email("Enter a valid email address"),
  password:  z.string()
    .min(8,           "Password must be at least 8 characters")
    .regex(/[A-Z]/,   "Must include an uppercase letter")
    .regex(/[0-9]/,   "Must include a number")
    .regex(/[^A-Za-z0-9]/, "Must include a special character"),
  confirm:   z.string(),
}).refine((d) => d.password === d.confirm, {
  message: "Passwords don't match",
  path: ["confirm"],
})
type FormValues = z.infer<typeof schema>

export function SignupForm({
  quoteToken,
  existingCustomerToken,
}: {
  quoteToken?: string
  existingCustomerToken?: string
}) {
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError]   = useState<string | null>(null)
  const [isPending, startTransition]    = useTransition()

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })
  const passwordValue = watch("password", "")

  function onSubmit(values: FormValues) {
    setServerError(null)
    startTransition(async () => {
      const fd = new FormData()
      fd.append("full_name", values.full_name)
      fd.append("email", values.email)
      fd.append("password", values.password)
      if (existingCustomerToken) fd.append("existing_customer", existingCustomerToken)
      else if (quoteToken) fd.append("quote", quoteToken)
      const result = await signUp(fd)
      if (result?.error) setServerError(result.error)
    })
  }

  const inputClass = (hasError: boolean) => cn(
    "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground shadow-sm transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1",
    hasError ? "border-destructive" : "border-input hover:border-muted-foreground"
  )

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {serverError}
        </div>
      )}

      {/* Full name */}
      <div>
        <label htmlFor="full_name" className="block text-sm font-medium text-foreground mb-1.5">
          Full name
        </label>
        <input
          id="full_name"
          type="text"
          autoComplete="name"
          {...register("full_name")}
          className={inputClass(!!errors.full_name)}
          placeholder="Jane Smith"
        />
        {errors.full_name && (
          <p className="mt-1.5 text-xs text-destructive">{errors.full_name.message}</p>
        )}
      </div>

      {/* Email */}
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1.5">
          Email address
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          {...register("email")}
          className={inputClass(!!errors.email)}
          placeholder="you@example.com"
        />
        {errors.email && (
          <p className="mt-1.5 text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      {/* Password */}
      <div>
        <label htmlFor="password" className="block text-sm font-medium text-foreground mb-1.5">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            {...register("password")}
            className={inputClass(!!errors.password)}
            placeholder="Min. 8 characters"
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {passwordValue.length > 0 && (
          <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
            {passwordRules.map((rule) => {
              const passing = rule.test(passwordValue)
              return (
                <li key={rule.key} className={`flex items-center gap-1.5 text-xs ${passing ? "text-emerald-600" : "text-muted-foreground"}`}>
                  {passing
                    ? <Check className="w-3 h-3 shrink-0" />
                    : <X className="w-3 h-3 shrink-0" />}
                  {rule.label}
                </li>
              )
            })}
          </ul>
        )}
        {errors.password && !passwordValue.length && (
          <p className="mt-1.5 text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      {/* Confirm password */}
      <div>
        <label htmlFor="confirm" className="block text-sm font-medium text-foreground mb-1.5">
          Confirm password
        </label>
        <input
          id="confirm"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          {...register("confirm")}
          className={inputClass(!!errors.confirm)}
          placeholder="Re-enter password"
        />
        {errors.confirm && (
          <p className="mt-1.5 text-xs text-destructive">{errors.confirm.message}</p>
        )}
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        By creating an account you agree to our{" "}
        <a href="/privacy" className="underline underline-offset-2 hover:text-navy">Privacy Policy</a>
        {" "}and{" "}
        <a href="/terms" className="underline underline-offset-2 hover:text-navy">Terms of Use</a>.
      </p>

      <button
        type="submit"
        disabled={isPending}
        className="w-full flex items-center justify-center gap-2 rounded-lg bg-gold py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-gold-light transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
      >
        {isPending ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Creating account…</>
        ) : (
          "Create secure account"
        )}
      </button>
    </form>
  )
}
