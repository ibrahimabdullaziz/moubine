import { z } from 'zod'

import { isLocale, type Locale } from '@/i18n/locales'

export const MAX_RANGE_DAYS = 31
const DAY = 24 * 60 * 60 * 1000

const query = z.object({
  course: z.string().trim().min(1).max(120),
  locale: z.string().optional(),
  from: z.iso.datetime({ offset: true }).or(z.iso.date()).optional(),
  to: z.iso.datetime({ offset: true }).or(z.iso.date()).optional(),
})

export type SlotRange = { course: string; locale: Locale; from: Date; to: Date }

/**
 * The question asked of `GET /api/slots`: which course, and from when to when. A missing `from` is
 * now, a missing `to` is a month later. The range is cut to 31 days and to the days booking is
 * open (`horizonDays`), and never starts in the past. Pure: `now` comes in.
 */
export function parseSlotRange(
  params: Record<string, string | undefined>,
  now: Date,
  horizonDays: number,
): { ok: true; value: SlotRange } | { ok: false } {
  const parsed = query.safeParse(params)
  if (!parsed.success) return { ok: false }
  const { course, from, to } = parsed.data
  const locale: Locale = isLocale(parsed.data.locale) ? parsed.data.locale : 'fr'

  const start = Math.max(from ? Date.parse(from) : now.getTime(), now.getTime())
  const asked = to ? Date.parse(to) : start + MAX_RANGE_DAYS * DAY
  if (Number.isNaN(start) || Number.isNaN(asked) || asked <= start) return { ok: false }
  const end = Math.min(asked, start + MAX_RANGE_DAYS * DAY, now.getTime() + horizonDays * DAY)
  if (end <= start) return { ok: false }
  return { ok: true, value: { course, locale, from: new Date(start), to: new Date(end) } }
}
