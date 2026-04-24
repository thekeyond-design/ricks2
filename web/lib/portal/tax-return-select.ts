/** Columns safe for client-facing queries (excludes internal_notes). */
export const TAX_RETURN_CLIENT_COLUMNS =
  "id, client_id, tax_year, service_type, status, assigned_staff_id, created_at, updated_at" as const
