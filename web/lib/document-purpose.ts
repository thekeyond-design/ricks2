export const DOCUMENT_PURPOSES = ["general", "tax", "bookkeeping", "advisory"] as const

export type DocumentPurpose = (typeof DOCUMENT_PURPOSES)[number]

export const DOCUMENT_PURPOSE_LABELS: Record<DocumentPurpose, string> = {
  general: "General",
  tax: "Tax",
  bookkeeping: "Bookkeeping",
  advisory: "Advisory",
}

export function isDocumentPurpose(value: string): value is DocumentPurpose {
  return (DOCUMENT_PURPOSES as readonly string[]).includes(value)
}

export const DEFAULT_DOCUMENT_PURPOSE: DocumentPurpose = "tax"
