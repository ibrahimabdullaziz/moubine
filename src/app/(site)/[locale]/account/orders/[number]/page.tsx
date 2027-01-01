import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { AccountPage } from '@/components/site/account/AccountPage'
import { CopyButton } from '@/components/site/orders/CopyButton'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { track } from '@/components/site/track'
import { Badge } from '@/components/ui/Badge'
import { Link } from '@/components/ui/Link'
import { getOwnOrder, getTransferDetails } from '@/data/orders'
import { getSessionUser } from '@/data/session'
import { ORDER_EXPIRES_AFTER_DAYS } from '@/domain/orders/orders'
import type { LocalizedPage } from '@/i18n/alternates'
import { formatDate, formatPrice } from '@/i18n/format'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'
import { redirect } from '@/i18n/navigation'

const DAY = 24 * 60 * 60 * 1000

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Orders.order')
  // Personal: never in a search engine.
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * One order of the signed-in account (Order screen): what was bought, the amount, and while it
 * waits for payment the bank details with a copy button each and the WhatsApp message to send the
 * receipt. The details are read here, for this customer only; they never go in a WhatsApp message.
 * An order that is not yours answers 404.
 */
export default async function OrderPage({
  params,
}: PageProps<'/[locale]/account/orders/[number]'>) {
  const current = await getLocale()
  const locale = isLocale(current) ? current : DEFAULT_LOCALE
  const { number } = await params
  const user = await getSessionUser()
  if (!user) redirect({ href: '/account/login', locale })

  const order = await getOwnOrder(number, user!.id)
  if (!order) notFound()

  const same = { number }
  const page: LocalizedPage = {
    pathname: '/account/orders/[number]',
    slugs: { fr: same, ar: same, en: same },
  }
  const t = await getTranslations('Orders.order')
  const home = await getTranslations('Account.home')
  const zone = user!.timezone || 'Europe/Paris'
  const money = (cents: number) => formatPrice(cents, locale, order.currency)
  const waiting = order.status === 'awaiting_payment' || order.status === 'under_review'
  const details = waiting ? await getTransferDetails(locale) : null
  const lastDay = new Date(Date.parse(order.createdAt) + ORDER_EXPIRES_AFTER_DAYS * DAY)

  const rows: [string, string][] = [
    [t('package'), order.packageName ?? ''],
    [t('minutes'), t('minutesValue', { minutes: order.minutes ?? 0 })],
    [t('validity'), t('validityValue', { days: order.validityDays ?? 0 })],
  ]
  if (order.discountCents) {
    rows.push([t('listPrice'), money(order.listPriceCents ?? order.amountCents)])
    rows.push([t('discount'), `−${money(order.discountCents)}`])
  }
  rows.push([t('total'), money(order.amountCents)])

  const transferRows: [string, string | null, boolean][] = details
    ? [
        [t('transfer.holder'), details.holder, false],
        [t('transfer.bank'), details.bank, false],
        [t('transfer.iban'), details.iban, true],
        [t('transfer.bic'), details.bic, true],
        [t('transfer.amount'), money(order.amountCents), true],
        [t('transfer.reference'), order.number ?? number, true],
      ]
    : []

  return (
    <AccountPage
      page={page}
      crumbs={[{ label: home('title'), href: '/account' }, { label: number }]}
      title={t('title', { number })}
    >
      <div className="flex max-w-[40rem] flex-col gap-10">
        <div>
          <Badge tone={order.status === 'paid' ? 'success' : 'neutral'}>
            {t(`status.${order.status}`)}
          </Badge>
        </div>

        <dl className="grid grid-cols-1 gap-x-8 gap-y-1 rounded-card bg-mint p-8 sm:grid-cols-[auto_1fr] sm:gap-y-3">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="mb-3 font-medium sm:mb-0">
                <bdi>{value}</bdi>
              </dd>
            </div>
          ))}
        </dl>

        {order.status === 'paid' && (
          <div className="flex flex-col gap-4">
            <p>
              {t('notes.paid', {
                date: formatDate(
                  new Date(
                    Date.parse(order.paidAt ?? order.updatedAt) + (order.validityDays ?? 0) * DAY,
                  ),
                  locale,
                  zone,
                ),
              })}
            </p>
            <Link href={{ pathname: '/account/orders/[number]/receipt', params: { number } }}>
              {t('receipt')}
            </Link>
          </div>
        )}
        {order.status === 'under_review' && <p>{t('notes.under_review')}</p>}
        {order.status === 'cancelled' && (
          <div className="flex flex-col gap-4">
            <p>{t('notes.cancelled')}</p>
            <Link href="/account/orders/new">{t('newOrder')}</Link>
          </div>
        )}
        {order.status === 'refunded' && <p>{t('notes.refunded')}</p>}

        {waiting && (
          <section aria-labelledby="transfer" className="flex flex-col gap-6">
            <h2
              id="transfer"
              className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]"
            >
              {t('transfer.title')}
            </h2>
            <p>{t('transfer.intro')}</p>
            {details ? (
              <dl className="flex flex-col divide-y divide-line rounded-card border border-line bg-white">
                {transferRows
                  .filter(([, value]) => value)
                  .map(([label, value, copy]) => (
                    <div
                      key={label}
                      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-3"
                    >
                      <div>
                        <dt className="text-base text-muted">{label}</dt>
                        <dd className="font-medium">
                          <bdi dir="ltr">{value}</bdi>
                        </dd>
                      </div>
                      {copy && (
                        <CopyButton
                          value={value!}
                          label={`${t('transfer.copy')} ${label}`}
                          done={t('transfer.copied')}
                        />
                      )}
                    </div>
                  ))}
              </dl>
            ) : (
              <p>{t('transfer.notSet')}</p>
            )}
            {details?.note && <p className="text-muted">{details.note}</p>}
            <p className="text-muted">{t('transfer.warning')}</p>
            <div className="flex flex-col items-start gap-3">
              <WhatsAppLink
                variant="primary"
                message={t.raw('transfer.whatsappMessage') as string}
                data={{ number: order.number ?? number, amount: money(order.amountCents) }}
                tracking={track('whatsapp', { location: 'order' })}
              >
                {t('transfer.whatsapp')}
              </WhatsAppLink>
              <p className="text-muted">{t('transfer.attach')}</p>
            </div>
            <p className="text-muted">
              {t('transfer.expires', {
                days: ORDER_EXPIRES_AFTER_DAYS,
                date: formatDate(lastDay, locale, zone),
              })}
            </p>
          </section>
        )}
      </div>
    </AccountPage>
  )
}
