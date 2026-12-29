import { z } from 'zod'

export const CONTACT_LIMITS = { name: 120, email: 254, messageMin: 10, message: 3000, from: 80 }

/** What the visitor may be told is wrong: a key under `Contact.form.errors`, never raw text. */
export type ContactField = 'name' | 'email' | 'message'

const schema = z.object({
  name: z.string().trim().min(1).max(CONTACT_LIMITS.name),
  email: z.string().trim().toLowerCase().max(CONTACT_LIMITS.email).pipe(z.email()),
  message: z.string().trim().min(CONTACT_LIMITS.messageMin).max(CONTACT_LIMITS.message),
})

export type ContactInput = z.infer<typeof schema>

export type ContactParse =
  { ok: true; data: ContactInput } | { ok: false; errors: Partial<Record<ContactField, true>> }

/** Checks the three fields of the contact form. Unknown keys are ignored. */
export function parseContact(raw: Record<string, unknown>): ContactParse {
  const result = schema.safeParse({
    name: raw.name ?? '',
    email: raw.email ?? '',
    message: raw.message ?? '',
  })
  if (result.success) return { ok: true, data: result.data }
  const errors: Partial<Record<ContactField, true>> = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (field === 'name' || field === 'email' || field === 'message') errors[field] = true
  }
  return { ok: false, errors }
}

/**
 * A hidden field that people never see: only a bot fills it. The visitor of a bot gets the same
 * "received" answer, so it learns nothing, and nothing is saved.
 */
export function isHoneypotFilled(value: unknown): boolean {
  return typeof value === 'string' && value.trim() !== ''
}

export const CONTACT_RATE = { perEmailPerHour: 3, perHour: 30 } as const

/**
 * Too many messages in the last hour, from the same address or from everyone (a flood from many
 * addresses). Counts come from the saved messages, so it works across servers and keeps no IP.
 */
export function isContactRateLimited(recent: { sameEmail: number; all: number }): boolean {
  return recent.sameEmail >= CONTACT_RATE.perEmailPerHour || recent.all >= CONTACT_RATE.perHour
}

/** A single line safe for an e-mail subject or header: no line breaks, bounded. */
export function oneLine(value: string, max = 80): string {
  return value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/**
 * The page name the visitor came from (`?from=`), for the WhatsApp message. It is shown inside a
 * pre-typed chat message the visitor still reviews, and only plain text goes through: no links,
 * no markup, at most 80 characters.
 */
export function cleanFrom(value: string | null | undefined): string {
  if (!value) return ''
  return oneLine(value.replace(/[<>]/g, '').replace(/https?:\/\/\S+/gi, ''), CONTACT_LIMITS.from)
}
