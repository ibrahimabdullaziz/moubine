import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { AccountPage } from '@/components/site/account/AccountPage'
import { MessagePreview } from '@/components/site/ChatBubble'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { buttonClasses } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import { getTrialConfirmation } from '@/data/trialConfirmation'
import { readConfirmToken } from '@/domain/booking/confirmToken'
import { env } from '@/env'
import type { LocalizedPage } from '@/i18n/alternates'
import { formatDateTime } from '@/i18n/format'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/book/confirm' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Booking.confirm')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * The page after booking (Confirm screen): what was booked, the one step left (the WhatsApp
 * message that confirms it), a calendar file, and the contact page for someone without WhatsApp.
 * Opened by the signed link the booking form sends the visitor to; a wrong or old link is a 404.
 * The message opens WhatsApp from a real link the visitor presses, never by itself: browsers
 * block a window opened without a click.
 */
export default async function ConfirmPage({ searchParams }: PageProps<'/[locale]/book/confirm'>) {
  const current = await getLocale()
  const locale = isLocale(current) ? current : DEFAULT_LOCALE
  const { token } = await searchParams
  const number = readConfirmToken(
    typeof token === 'string' ? token : null,
    env.PAYLOAD_SECRET,
    new Date(),
  )
  const booking = number ? await getTrialConfirmation(number, locale) : null
  if (!booking || typeof token !== 'string') notFound()

  const t = await getTranslations('Booking.confirm')
  const book = await getTranslations('Booking')
  const when = formatDateTime(booking.startsAt, locale, booking.timeZone)
  const minutes = Math.round((Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / 60000)

  const data = { number: booking.number, course: booking.course, time: when, name: booking.name }
  const message = (t.raw('whatsappMessage') as string).replace(/\{(\w+)\}/g, (_, key: string) =>
    String(data[key as keyof typeof data] ?? ''),
  )

  const rows: [string, string][] = [
    [t('number'), booking.number],
    [t('course'), booking.course],
    [t('teacher'), booking.teacher],
    [t('when'), when],
    [t('length'), t('minutes', { minutes })],
  ]

  return (
    <AccountPage
      page={page}
      crumbs={[{ label: book('title'), href: '/book' }, { label: t('title') }]}
      title={t('title')}
      lead={t('lead')}
    >
      <dl className="mb-8 grid max-w-[34rem] grid-cols-1 gap-x-8 gap-y-1 rounded-card bg-mint p-8 sm:grid-cols-[auto_1fr] sm:gap-y-3">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="mb-3 font-medium sm:mb-0">
              <bdi>{value}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mb-8 text-muted">
        {t('zone', {
          zone: (booking.timeZone.split('/').pop() ?? booking.timeZone).replace(/_/g, ' '),
        })}
      </p>
      <MessagePreview
        className="max-w-[34rem]"
        label={t('messageLabel')}
        message={message}
        action={
          <WhatsAppLink
            variant="primary"
            icon="chat"
            block
            message={t.raw('whatsappMessage') as string}
            data={data}
            tracking={track('whatsapp', { location: 'confirm' })}
          >
            {t('whatsapp')}
          </WhatsAppLink>
        }
        note={t('messageNote')}
      />
      <div className="mt-6">
        <a
          href={`/api/booking/ics?token=${encodeURIComponent(token)}`}
          download
          className={buttonClasses({ variant: 'secondary' })}
        >
          {t('calendar')}
        </a>
      </div>
      <p className="mt-10 text-muted">
        {t('noWhatsapp')} <Link href="/contact">{t('contact')}</Link>
      </p>
    </AccountPage>
  )
}
