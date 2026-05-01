"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { signIn } from "./actions"
import { cn } from "@/lib/utils"

const schema = z.object({
  email:    z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
})
type FormValues = z.infer<typeof schema>

export function LoginForm({
  redirectTo,
  appearance = "default",
}: {
  redirectTo?: string
  /** Dark fields for staff / premium console sign-in surfaces */
  appearance?: "default" | "dark"
}) {
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError]   = useState<string | null>(null)
  const [isPending, startTransition]    = useTransition()

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  function onSubmit(values: FormValues) {
    setServerError(null)
    startTransition(async () => {
      const fd = new FormData()
      fd.append("email", values.email)
      fd.append("password", values.password)
      if (redirectTo) fd.append("next", redirectTo)
      const result = await signIn(fd)
      if (result?.error) setServerError(result.error)
    })
  }

  const dark = appearance === "dark"

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError && (
        <div
          className={cn(
            "rounded-lg border px-4 py-3 text-sm",
            dark
              ? "border-rose-500/40 bg-rose-950/40 text-rose-200"
              : "border-destructive/30 bg-destructive/5 text-destructive"
          )}
        >
          {serverError}
        </div>
      )}

      {/* Email */}
      <div>
        <label
          htmlFor="email"
          className={cn("mb-1.5 block text-sm font-medium", dark ? "text-slate-200" : "text-foreground")}
        >
          Email address
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          {...register("email")}
          className={cn(
            "w-full rounded-lg border px-3.5 py-2.5 text-sm shadow-sm transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A98A5A] focus-visible:ring-offset-0",
            dark
              ? cn(
                  "border-slate-600 bg-slate-900/50 text-white placeholder:text-slate-500",
                  errors.email ? "border-rose-500" : "hover:border-slate-500"
                )
              : cn(
                  "border-input bg-white text-foreground placeholder:text-muted-foreground",
                  errors.email ? "border-destructive" : "hover:border-muted-foreground"
                )
          )}
          placeholder="you@example.com"
        />
        {errors.email && (
          <p className="mt-1.5 text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      {/* Password */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="password"
            className={cn("block text-sm font-medium", dark ? "text-slate-200" : "text-foreground")}
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className={cn(
              "text-xs transition-colors",
              dark ? "text-slate-400 hover:text-white" : "text-muted-foreground hover:text-navy"
            )}
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            {...register("password")}
            className={cn(
              "w-full rounded-lg border px-3.5 py-2.5 pr-10 text-sm shadow-sm transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A98A5A] focus-visible:ring-offset-0",
              dark
                ? cn(
                    "border-slate-600 bg-slate-900/50 text-white placeholder:text-slate-500",
                    errors.password ? "border-rose-500" : "hover:border-slate-500"
                  )
                : cn(
                    "border-input bg-white text-foreground",
                    errors.password ? "border-destructive" : "hover:border-muted-foreground"
                  )
            )}
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className={cn(
              "absolute right-3 top-1/2 -translate-y-1/2 transition-colors",
              dark ? "text-slate-400 hover:text-white" : "text-muted-foreground hover:text-foreground"
            )}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {errors.password && (
          <p className="mt-1.5 text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className={cn(
          "flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A98A5A] focus-visible:ring-offset-2",
          dark
            ? "bg-white text-[#0F172A] hover:bg-slate-100"
            : "bg-gold text-white hover:bg-gold-light focus-visible:ring-gold"
        )}
      >
        {isPending ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Signing in…</>
        ) : (
          "Sign in to portal"
        )}
      </button>
    </form>
  )
}
