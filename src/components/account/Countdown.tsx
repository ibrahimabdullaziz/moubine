'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

import { countdown } from '@/domain/sessions/countdown'

/**
 * "Dans 20 minutes", refreshed every 30 seconds. Rendered only in the browser, where the clock
 * is the visitor's: the server would print a time already wrong on arrival. The line keeps its
 * height before that, so nothing moves when it appears.
 * Needs the `Countdown` messages from a `NextIntlClientProvider` (see `SessionCard`).
 */
export function Countdown({
  start,
  durationMinutes,
  className,
}: {
  start: string
  durationMinutes: number
  className?: string
}) {
  const t = useTranslations('Countdown')
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    // The first tick is deferred too: setting state synchronously in an effect re-renders twice.
    const first = setTimeout(() => setNow(new Date()), 0)
    const timer = setInterval(() => setNow(new Date()), 30_000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [])

  let text = '\u00a0'
  if (now) {
    const state = countdown(new Date(start), now, durationMinutes)
    text =
      state.kind === 'until'
        ? t(state.unit, { count: state.value })
        : state.kind === 'live'
          ? t('live')
          : t('past')
  }

  return <span className={className}>{text}</span>
}
