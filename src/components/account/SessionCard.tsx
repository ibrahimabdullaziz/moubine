import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { cn } from '@/components/ui/cn'
import { capitalize, formatDate, formatTime, timeZoneLabel } from '@/i18n/format'
import type { Locale } from '@/i18n/locales'

import { Countdown } from './Countdown'

/**
 * The next session, the main block of the student and teacher dashboards: how long until it
 * starts, the time in gold, the day and the time zone, what it is and with whom, then the
 * actions (a `WhatsAppLink` and "Déplacer"). The session is a WhatsApp call: no meeting link.
 * `size="hero"` for the student's desktop screen, `compact` for the teacher's phone.
 */
export async function SessionCard({
  start,
  durationMinutes,
  timeZone,
  locale,
  zoneLabel,
  heading,
  title,
  person,
  note,
  actions,
  footnote,
  size = 'hero',
  className,
}: {
  /** UTC instant, ISO 8601. */
  start: string
  durationMinutes: number
  /** The viewer's zone: the student's for the student, the teacher's for the teacher. */
  timeZone: string
  locale: Locale
  /**
   * The zone as people say it, with the city: "heure de Paris", "بتوقيت القاهرة". Without it,
   * the zone's generic name from Intl ("heure d’Europe centrale").
   */
  zoneLabel?: string
  /** "Prochaine séance". Without it, the countdown takes its place. */
  heading?: ReactNode
  /** The course: "Lire le Coran depuis zéro". */
  title: ReactNode
  /** "avec [Nom de l’enseignant]" or the student's name. */
  person?: ReactNode
  /** The teacher's last note, for the teacher's view only. */
  note?: ReactNode
  actions?: ReactNode
  footnote?: ReactNode
  size?: 'hero' | 'compact'
  className?: string
}) {
  const messages = await getMessages()
  const t = await getTranslations('Components')
  const hero = size === 'hero'

  return (
    <section
      className={cn(
        'flex flex-col items-start bg-green text-paper',
        hero ? 'gap-2 rounded-card p-[clamp(28px,4vw,52px)]' : 'gap-1.5 rounded-[28px] p-[26px]',
        className,
      )}
    >
      {heading ? (
        <h2 className="font-body text-lg font-normal text-muted-on-dark">{heading}</h2>
      ) : (
        <NextIntlClientProvider messages={{ Countdown: messages.Countdown }}>
          <Countdown
            start={start}
            durationMinutes={durationMinutes}
            className="text-muted-on-dark"
          />
        </NextIntlClientProvider>
      )}
      <time
        dateTime={start}
        className={cn(
          'font-display leading-[1.15] font-normal text-gold',
          hero ? 'text-[clamp(64px,8vw,104px)]' : 'text-[60px] leading-[1.2]',
        )}
      >
        <bdi>{formatTime(start, locale, timeZone)}</bdi>
      </time>
      <p className={cn('font-medium', hero ? 'text-[22px]' : 'text-[21px]')}>
        {capitalize(formatDate(start, locale, timeZone), locale)}
        <span className="font-normal text-muted-on-dark">
          {t('comma')}
          {zoneLabel ?? timeZoneLabel(timeZone, locale, start)}
        </span>
      </p>
      {person && (
        <p className={cn(hero ? 'text-muted-on-dark' : 'text-[21px] font-medium')}>{person}</p>
      )}
      <p className="text-muted-on-dark">{title}</p>
      {note && <p className="text-muted-on-dark">{note}</p>}
      {actions && (
        <div
          className={cn(
            'flex flex-wrap items-center gap-x-7 gap-y-2',
            hero ? 'mt-[18px]' : 'mt-3.5',
          )}
        >
          {actions}
        </div>
      )}
      {footnote && <p className="text-base text-muted-on-dark">{footnote}</p>}
    </section>
  )
}
