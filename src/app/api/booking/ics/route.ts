import { getTranslations } from 'next-intl/server'
import { NextResponse } from 'next/server'

import { getTrialConfirmation } from '@/data/trialConfirmation'
import { readConfirmToken } from '@/domain/booking/confirmToken'
import { buildIcs } from '@/domain/booking/ics'
import { env } from '@/env'
import { DEFAULT_LOCALE } from '@/i18n/locales'

/**
 * `GET /api/booking/ics?token=…`: the booking of a confirmation link as a calendar file. The same
 * signed token as the confirmation page; a wrong or old one is a 404, as for any record that is
 * not yours. Never cached or indexed: it holds a private booking.
 */
export async function GET(request: Request) {
  const now = new Date()
  const token = new URL(request.url).searchParams.get('token')
  const number = readConfirmToken(token, env.PAYLOAD_SECRET, now)
  const booking = number ? await getTrialConfirmation(number, DEFAULT_LOCALE) : null
  if (!booking) return new NextResponse(null, { status: 404 })

  const t = await getTranslations({ locale: booking.locale, namespace: 'Booking.confirm.ics' })
  const body = buildIcs({
    uid: booking.number,
    startsAt: new Date(booking.startsAt),
    endsAt: new Date(booking.endsAt),
    summary: t('summary'),
    description: t('description', { number: booking.number }),
    now,
  })
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${booking.number}.ics"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
