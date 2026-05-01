const site = () => process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://ricksaccounting.com"

function wrap(title: string, inner: string) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title></head>
<body style="font-family:system-ui,-apple-system,sans-serif;line-height:1.5;color:#1a2744;max-width:560px;margin:0 auto;padding:24px">
${inner}
<p style="margin-top:28px;font-size:12px;color:#64748b">Rick Accounting · Thomasville, NC</p>
</body></html>`
}

export function buildNurtureLeadEmail(day: 1 | 2 | 4 | 6 | 10, firstName: string | null) {
  const name = firstName?.trim() || "there"
  const base = site()
  const subjects: Record<typeof day, string> = {
    1: "Your tax checklist + what to do next",
    2: "Still planning your filing? Here is the fastest path",
    4: "Avoid the most common delay on new returns",
    6: "Ready when you are — secure quote in minutes",
    10: "Last note from us before we get quiet",
  }
  const bodies: Record<typeof day, string> = {
    1: `<p>Hi ${name},</p><p>Thanks again for downloading the 2025 tax checklist. If you have not started yet, the next step is a short discovery flow so we can quote your return accurately.</p><p><a href="${base}/get-started" style="color:#c8821a;font-weight:600">Start your quote →</a></p>`,
    2: `<p>Hi ${name},</p><p>Most people wait until forms pile up. Starting early locks your spot and gives us time to catch credits you might miss.</p><p><a href="${base}/get-started" style="color:#c8821a;font-weight:600">Continue your quote →</a></p>`,
    4: `<p>Hi ${name},</p><p>The biggest delay we see is missing W-2s and 1099s. Use the checklist you grabbed to gather those first — it speeds everything up once you upload in the portal.</p><p><a href="${base}/downloads/new-client-checklist.txt" style="color:#c8821a;font-weight:600">Open checklist again →</a></p>`,
    6: `<p>Hi ${name},</p><p>Whenever you are ready, you can pick a deposit or a lower-cost consultation, then create your secure portal account after payment.</p><p><a href="${base}/get-started" style="color:#c8821a;font-weight:600">Get started →</a> · <a href="${base}/contact#schedule" style="color:#1a2744">Schedule a call</a></p>`,
    10: `<p>Hi ${name},</p><p>If timing was not right before, no problem. We are here when you want to move forward — reply to this email or book a consultation on the site.</p><p><a href="${base}/contact#schedule" style="color:#c8821a;font-weight:600">Book consultation →</a></p>`,
  }
  return { subject: subjects[day], html: wrap(subjects[day], bodies[day]) }
}

export function buildAbandonQuoteEmail() {
  const base = site()
  const subject = "Your quote checkout is still open"
  const html = wrap(
    subject,
    `<p>Hi,</p><p>We noticed you started onboarding checkout but did not finish. If you still plan to work with us, you can pick up where you left off.</p><p><a href="${base}/get-started" style="color:#c8821a;font-weight:600">Return to get started →</a></p><p>If you hit a card or browser issue, reply to this email and we will help.</p>`
  )
  return { subject, html }
}

export function buildPaidNoSignupEmail(variant: "first" | "second", quoteToken: string) {
  const base = site()
  const subject =
    variant === "first" ? "Next step: create your portal account" : "Reminder: finish portal signup"
  const signup = `${base}/signup?quote=${encodeURIComponent(quoteToken)}`
  const html = wrap(
    subject,
    `<p>Hi,</p><p>We received your payment — thank you. To attach it to your file, create your secure client account using the same email you used at checkout.</p><p><a href="${signup}" style="color:#c8821a;font-weight:600">Continue to signup →</a></p><p>If this link does not work, return from your payment confirmation page or contact the office.</p>`
  )
  return { subject, html }
}

export function buildNoUploadEmail() {
  const base = site()
  const subject = "Upload your documents when you are ready"
  const html = wrap(
    subject,
    `<p>Hi,</p><p>Your portal is open. When you upload W-2s, 1099s, and other forms through the secure portal (not email), we can start prep without delay.</p><p><a href="${base}/portal/upload" style="color:#c8821a;font-weight:600">Open secure upload →</a></p>`
  )
  return { subject, html }
}

export function buildBookingConfirmation(input: {
  attendeeName: string | null
  startLabel: string
}) {
  const base = site()
  const prep = `${base}/consultation-prep`
  const subject = `Confirmed: your appointment (${input.startLabel})`
  const name = input.attendeeName?.trim() || "there"
  const html = wrap(
    subject,
    `<p>Hi ${name},</p><p>Your appointment is confirmed for <strong>${input.startLabel}</strong>.</p><p>Please take two minutes to complete the pre-call questionnaire so we can make the most of your time:</p><p><a href="${prep}" style="color:#c8821a;font-weight:600">Pre-call questionnaire →</a></p><p>Need to reschedule? Use your Cal.com link from the booking email or contact the office.</p>`
  )
  return { subject, html }
}

export function buildBookingReminder(input: { attendeeName: string | null; startLabel: string }) {
  const base = site()
  const prep = `${base}/consultation-prep`
  const subject = `Reminder: appointment tomorrow (${input.startLabel})`
  const name = input.attendeeName?.trim() || "there"
  const html = wrap(
    subject,
    `<p>Hi ${name},</p><p>This is a friendly reminder about your appointment <strong>${input.startLabel}</strong>.</p><p>If you have not already, complete the pre-call form:</p><p><a href="${prep}" style="color:#c8821a;font-weight:600">Pre-call questionnaire →</a></p>`
  )
  return { subject, html }
}

const reviewUrl = () => process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() ?? ""

export function buildPostFiledTaxPlanningEmail(taxYear: number) {
  const base = site()
  const subject = `Now that ${taxYear} is filed — a quick planning idea`
  const html = wrap(
    subject,
    `<p>Hi,</p><p>With your ${taxYear} return filed, it is a natural time to look ahead: estimated payments, retirement contributions, and timing for next year.</p><p><a href="${base}/advanced-planning" style="color:#c8821a;font-weight:600">Explore advanced planning →</a></p><p>Reply if you would like a short planning touchpoint on the calendar.</p>`
  )
  return { subject, html }
}

export function buildPostFiledBookkeepingEmail(taxYear: number) {
  const base = site()
  const subject = `Keep ${taxYear} momentum — bookkeeping & advisory`
  const html = wrap(
    subject,
    `<p>Hi,</p><p>Many clients move from tax season into lighter-touch bookkeeping or quarterly reviews so there are no year-end surprises.</p><p><a href="${base}/bookkeeping-payroll" style="color:#c8821a;font-weight:600">Bookkeeping & payroll →</a> · <a href="${base}/business-services" style="color:#1a2744;font-weight:600">Business services →</a></p>`
  )
  return { subject, html }
}

export function buildPostFiledEstateReferralEmail(taxYear: number) {
  const base = site()
  const subject = `Insurance & estate coordination (referral partners)`
  const html = wrap(
    subject,
    `<p>Hi,</p><p>After ${taxYear} filing, some families want introductions to licensed insurance or estate attorneys we trust. We do not sell those products — we only coordinate warm introductions when it fits your goals.</p><p><a href="${base}/contact" style="color:#c8821a;font-weight:600">Request an introduction →</a></p>`
  )
  return { subject, html }
}

export function buildPostFiledSubscriptionEmail(taxYear: number) {
  const base = site()
  const subject = `Ongoing support after ${taxYear} filing`
  const html = wrap(
    subject,
    `<p>Hi,</p><p>If you would like recurring bookkeeping, payroll, or advisory check-ins, we can propose a simple monthly rhythm that matches your business.</p><p><a href="${base}/contact#schedule" style="color:#c8821a;font-weight:600">Schedule a follow-up →</a> · <a href="${base}/pricing" style="color:#1a2744">View pricing context →</a></p>`
  )
  return { subject, html }
}

export function buildReviewRequestMilestoneEmail(taxYear: number) {
  const base = site()
  const subject = `Thank you — quick favor for your ${taxYear} return`
  const url = reviewUrl()
  const reviewBlock = url
    ? `<p><a href="${url}" style="color:#c8821a;font-weight:600">Leave a short review →</a></p>`
    : `<p>If you were happy with our work, reply to this message and we will send the best link for a short public review.</p>`
  const html = wrap(
    subject,
    `<p>Hi,</p><p>Your ${taxYear} return is wrapped up on our side. If everything met your expectations, a sentence or two in a review helps other local families find dependable help.</p>${reviewBlock}<p>Thank you again for trusting us with your taxes.</p><p><a href="${base}/portal/messages" style="color:#1a2744">Message the team →</a></p>`
  )
  return { subject, html }
}

export function buildReferralReminderSoftEmail(taxYear: number) {
  const base = site()
  const subject = `Know someone who needs calm, organized tax help?`
  const html = wrap(
    subject,
    `<p>Hi,</p><p>Many of our best new clients still come from referrals. If a friend or colleague is stressed about ${taxYear} or next year, feel free to forward our site or have them mention your name when they reach out.</p><p><a href="${base}/" style="color:#c8821a;font-weight:600">Share our homepage →</a></p>`
  )
  return { subject, html }
}
