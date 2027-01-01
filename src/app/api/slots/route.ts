import { NextResponse } from 'next/server'

import { findSlots, getSlotSettings } from '@/data/slots'
import { parseSlotRange } from '@/domain/booking/slotRange'

/**
 * `GET /api/slots?course=<slug>&locale=fr&from=2027-01-15&to=2027-02-14[&trial=1]`: the free times of a
 * course, at most 31 days at a time and only while booking is open. Public, so it answers with
 * times and the teacher's page slug and nothing about anyone's bookings. Kept a few seconds at
 * most: the final check is made on the database when someone books.
 */
export async function GET(request: Request) {
  const now = new Date()
  const { horizonDays } = await getSlotSettings()
  const params = Object.fromEntries(new URL(request.url).searchParams)
  const range = parseSlotRange(params, now, horizonDays)
  if (!range.ok) return NextResponse.json({ error: 'invalid_range' }, { status: 400 })

  const trial = params.trial === '1'
  const slots = await findSlots(range.value, now, { trial })
  if (!slots) return NextResponse.json({ error: 'unknown_course' }, { status: 404 })
  return NextResponse.json(
    { slots },
    { headers: { 'Cache-Control': 'public, max-age=5, stale-while-revalidate=0' } },
  )
}
