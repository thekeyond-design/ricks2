"use client"

import type { ComponentProps } from "react"

type SelectProps = ComponentProps<"select">

export function AutoSubmitSelect({ onChange, className, ...props }: SelectProps) {
  return (
    <select
      {...props}
      className={className}
      onChange={(e) => {
        onChange?.(e)
        ;(e.target.form as HTMLFormElement | null)?.requestSubmit()
      }}
    />
  )
}
