const ERROR_MESSAGES: Record<string, string> = {
  duplicate: "A return for that tax year and service type already exists.",
  missing: "Please fill in tax year and service type.",
  year: "Tax year is not valid.",
  service: "Service type is not valid.",
  unknown: "Could not create return. Try again or check the database.",
}

export function ClientFolderFlash({
  returnCreated,
  returnError,
}: {
  returnCreated?: string
  returnError?: string
}) {
  if (returnCreated === "1") {
    return (
      <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        Tax return created successfully.
      </div>
    )
  }
  if (returnError) {
    const text = ERROR_MESSAGES[returnError] ?? ERROR_MESSAGES.unknown
    return (
      <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        {text}
      </div>
    )
  }
  return null
}
