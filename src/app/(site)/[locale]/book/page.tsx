import { randomUUID } from 'node:crypto'

import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { AccountPage } from '@/components/site/account/AccountPage'
import { TrialBooking, type TrialTexts } from '@/components/site/booking/TrialBooking'
import { EmptyState } from '@/components/site/States'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import { getCourse, getCourses } from '@/data/content'
import { getPublicSettings } from '@/data/settings'
import { getSlotSettings } from '@/data/slots'
import { turnstileEnabled } from '@/data/turnstile'
import { buildWhatsAppUrl } from '@/domain/messages/whatsapp'
import { USUAL_ZONES } from '@/domain/people/zones'
import { env } from '@/env'
import type { LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/book' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Booking')
  // Booking is a private step: kept out of search results, but not blocked in robots.txt.
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * Book a trial lesson (plan 19). `?course=` names the course; without it the visitor picks one.
 * Reads the address, so it is rendered per request and never indexed. The free times come from
 * `/api/slots` on the screen; without JavaScript the page still shows the course, the WhatsApp
 * link to ask for a time, and the way to the contact page.
 */
export default async function BookPage({ searchParams }: PageProps<'/[locale]/book'>) {
  const current = await getLocale()
  const locale = isLocale(current) ? current : DEFAULT_LOCALE
  const t = await getTranslations('Booking')
  const shell = await getTranslations('Shell')
  const zones = await getTranslations('TimeZones')
  const params = await searchParams
  const slug = typeof params.course === 'string' ? params.course : ''

  const [{ whatsappNumber }, settings] = await Promise.all([getPublicSettings(), getSlotSettings()])
  const crumbs = [{ label: t('title') }] as const
  const ask = (message: string) => buildWhatsAppUrl(whatsappNumber, message)

  if (!settings.trialEnabled) {
    return (
      <AccountPage page={page} crumbs={crumbs} title={t('title')}>
        <EmptyState
          title={t('title')}
          text={t('closed')}
          action={<WhatsAppLink variant="primary">{shell('whatsapp')}</WhatsAppLink>}
        />
      </AccountPage>
    )
  }

  const course = slug ? await getCourse(locale, slug) : null

  if (!course) {
    const courses = (await getCourses(locale)).filter((item) => item.slug)
    return (
      <AccountPage page={page} crumbs={crumbs} title={t('title')} lead={t('lead')}>
        <h2 className="mb-5 font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
          {t('chooseCourse.title')}
        </h2>
        <p className="mb-6 text-muted">{t('chooseCourse.lead')}</p>
        {courses.length ? (
          <ul className="flex max-w-[44rem] flex-col gap-3">
            {courses.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-mint p-5"
              >
                <span className="font-display text-xl font-medium">{item.title}</span>
                <ButtonLink
                  href={{ pathname: '/book', query: { course: item.slug! } }}
                  variant="secondary"
                  size="sm"
                >
                  {t('chooseCourse.pick')}
                </ButtonLink>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={t('chooseCourse.title')}
            text={t('chooseCourse.empty')}
            action={<WhatsAppLink variant="primary">{shell('whatsapp')}</WhatsAppLink>}
          />
        )}
      </AccountPage>
    )
  }

  const requestHref = ask(t('requestMessage', { course: course.title }))
  const texts = {
    timeZone: t('timeZone'),
    day: t('day'),
    morning: t('morning'),
    afternoon: t('afternoon'),
    noSlots: t('noSlots'),
    full: t('full'),
    slotsTitle: t('slotsTitle'),
    trialLength: t('trialLength', { minutes: settings.trialMinutes }),
    slotsError: t('slotsError'),
    retry: t('retry'),
    none: t('none'),
    requestTime: t('requestTime'),
    form: t.raw('form'),
    errors: t.raw('errors'),
  } as TrialTexts

  return (
    <AccountPage page={page} crumbs={crumbs} title={t('title')} lead={t('lead')}>
      <p className="mb-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-lg">
        <span>{t('courseLine', { course: course.title })}</span>
        <Link href="/book">{t('changeCourse')}</Link>
      </p>
      <TrialBooking
        texts={texts}
        locale={locale}
        course={course.slug!}
        horizonDays={settings.horizonDays}
        timeZones={USUAL_ZONES.map(([id, key]) => ({ id, label: zones(key) }))}
        requestKey={randomUUID()}
        turnstileSiteKey={turnstileEnabled() ? env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined}
        requestHref={requestHref}
      />
    </AccountPage>
  )
}
