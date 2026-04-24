"use server"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

export async function signIn(formData: FormData) {
  const email    = formData.get("email") as string
  const password = formData.get("password") as string
  const next     = (formData.get("next") as string) || "/portal/dashboard"

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return { error: "Invalid email or password. Please try again." }
  }

  redirect(next)
}
