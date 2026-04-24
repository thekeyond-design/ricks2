/**
 * US-oriented filing calendar hints for marketing and portal copy.
 * All phase boundaries use America/New_York (see `tax-time.ts`).
 *
 * Rule of thumb: in calendar year C you mostly work on the Form 1040 for tax year C−1
 * (due April 15 C, extension October 15 C). We keep `filingReturnYear = easternYear − 1` for copy.
 */

import { compareMonthDay, getEasternDateParts, TAX_FILING_TIME_ZONE } from "@/lib/tax-time"

export type TaxSeasonPhase = "filing_season" | "deadline_week" | "extension_season" | "year_end"

export interface TaxSeasonPublicContext {
  /** Eastern civil year (e.g. 2026). */
  calendarYear: number
  /** Form 1040 tax year in focus for this cycle (easternYear − 1). */
  filingReturnYear: number
  timeZone: typeof TAX_FILING_TIME_ZONE
  phase: TaxSeasonPhase
  heroTagline: string
  dashboardSeasonNote: string
  dashboardSecondaryNote: string | null
  filingContextLine: string
}

/**
 * Phase logic uses Eastern month/day vs Apr 1, Apr 15, and Oct 15 of the same Eastern year.
 */
export function getTaxSeasonPublicContext(referenceInstant: Date = new Date()): TaxSeasonPublicContext {
  const z = getEasternDateParts(referenceInstant)
  const calendarYear = z.year
  const filingReturnYear = calendarYear - 1
  const md = { month: z.month, day: z.day }

  let phase: TaxSeasonPhase
  if (compareMonthDay(md, { month: 10, day: 15 }) > 0) {
    phase = "year_end"
  } else if (compareMonthDay(md, { month: 4, day: 15 }) > 0) {
    phase = "extension_season"
  } else if (compareMonthDay(md, { month: 4, day: 1 }) >= 0 && compareMonthDay(md, { month: 4, day: 15 }) <= 0) {
    phase = "deadline_week"
  } else {
    phase = "filing_season"
  }

  const nextCalYear = calendarYear + 1

  let heroTagline: string
  let dashboardSeasonNote: string
  let dashboardSecondaryNote: string | null
  let filingContextLine: string

  switch (phase) {
    case "filing_season":
      heroTagline = `${filingReturnYear} filing season`
      dashboardSeasonNote = `We're in the main part of ${filingReturnYear} tax filing — upload forms as they arrive so nothing stacks up at the deadline.`
      dashboardSecondaryNote = `Most people file a ${filingReturnYear} return in ${calendarYear}; regular due date is usually April 15, ${calendarYear} (Eastern US calendar).`
      filingContextLine = `${filingReturnYear} individual returns in full swing — portal uploads stay encrypted end-to-end.`
      break
    case "deadline_week":
      heroTagline = `April ${calendarYear} · ${filingReturnYear} deadline`
      dashboardSeasonNote = `Deadline window: finish uploading ${filingReturnYear} documents and message us if you need an extension or a rush review.`
      dashboardSecondaryNote = `April 15, ${calendarYear} is the usual due date for most ${filingReturnYear} individual returns (Eastern).`
      filingContextLine = `April deadline week for ${filingReturnYear} returns — we're prioritizing intake and review.`
      break
    case "extension_season":
      heroTagline = `Extension & follow-up · ${filingReturnYear}`
      dashboardSeasonNote = `April 15, ${calendarYear} has passed for most ${filingReturnYear} returns. If you extended, we work toward October; if you're catching up, upload what you have and we'll map next steps.`
      dashboardSecondaryNote = `Estimated taxes for ${calendarYear} may still apply through the year — ask us if you pay estimates.`
      filingContextLine = `After April 15: ${filingReturnYear} extensions and cleanup through mid-October ${calendarYear} (Eastern).`
      break
    case "year_end":
    default:
      heroTagline = `${calendarYear} wrap-up`
      dashboardSeasonNote = `The October extension window for ${filingReturnYear} returns has ended. Focus now: clean ${calendarYear} records, withholding, and anything you want addressed before January ${nextCalYear}.`
      dashboardSecondaryNote = `January ${nextCalYear} starts the busy part of ${calendarYear} return filing as forms arrive.`
      filingContextLine = `Year-end: organize ${calendarYear} receipts and note major life changes (dates use Eastern US).`
      break
  }

  return {
    calendarYear,
    filingReturnYear,
    timeZone: TAX_FILING_TIME_ZONE,
    phase,
    heroTagline,
    dashboardSeasonNote,
    dashboardSecondaryNote,
    filingContextLine,
  }
}
