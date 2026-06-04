import {
  DOCUMENT_PURPOSE_LABELS,
  DOCUMENT_PURPOSES,
  type DocumentPurpose,
} from "@/lib/document-purpose"

export function DocumentPurposeSelect({
  value,
  onChange,
  id,
  className = "",
}: {
  value: DocumentPurpose
  onChange: (value: DocumentPurpose) => void
  id?: string
  className?: string
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value as DocumentPurpose)}
      className={`rounded-md border border-border bg-white px-2 py-1 text-xs font-medium text-foreground ${className}`}
      aria-label="Document category"
    >
      {DOCUMENT_PURPOSES.map((purpose) => (
        <option key={purpose} value={purpose}>
          {DOCUMENT_PURPOSE_LABELS[purpose]}
        </option>
      ))}
    </select>
  )
}
