import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { AccountPage } from '@/components/site/account/AccountPage'
import { getOwnOrder } from '@/data/orders'
import { getSessionUser } from '@/data/session'
import type { LocalizedPage } from '@/i18n/alternates'
import { formatDate, formatPrice } from '@/i18n/format'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'
import { redirect } from '@/i18n/navigation'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Orders.receipt')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * The receipt of a paid order, in the language of the page, with its own number. It is a proof of
 * payment, not a tax invoice (that format depends on the country of the business and is for an
 * accountant to set). To get a PDF the browser's "print to PDF" is enough. Only for the owner of
 * a paid or refunded order; anything else is a 404.
 */
export default async function ReceiptPage({
  params,
}: PageProps<'/[locale]/account/orders/[number]/receipt'>) {
  const current = await getLocale()
  const locale = isLocale(current) ? current : DEFAULT_LOCALE
  const { number } = await params
  const user = await getSessionUser()
  if (!user) redirect({ href: '/account/login', locale })

  const order = await getOwnOrder(number, user!.id)
  if (!order || !order.receiptNumber || !order.paidAt) notFound()

  const same = { number }
  const page: LocalizedPage = {
    pathname: '/account/orders/[number]/receipt',
    slugs: { fr: same, ar: same, en: same },
  }
  const t = await getTranslations('Orders.receipt')
  const o = await getTranslations('Orders.order')
  const site = await getTranslations('Site')
  const zone = user!.timezone || 'Europe/Paris'
  const rows: [string, string][] = [
    [t('date'), formatDate(order.paidAt!, locale, zone)],
    [t('order'), order.number ?? number],
    [o('package'), order.packageName ?? ''],
    [o('minutes'), o('minutesValue', { minutes: order.minutes ?? 0 })],
    [o('total'), formatPrice(order.amountCents, locale, order.currency)],
  ]
  if (order.transactionRef) rows.push([t('reference'), order.transactionRef])

  return (
    <AccountPage
      page={page}
      crumbs={[
        { label: number, href: { pathname: '/account/orders/[number]', params: { number } } },
        { label: t('title') },
      ]}
      title={t('title')}
    >
      <article className="flex max-w-[36rem] flex-col gap-6 rounded-card border border-line bg-white p-8">
        <p className="font-display text-2xl font-medium">{site('name')}</p>
        <p className="text-muted">
          <bdi>{t('number', { number: order.receiptNumber! })}</bdi>
        </p>
        <dl className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-[auto_1fr] sm:gap-y-3">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="mb-3 font-medium sm:mb-0">
                <bdi>{value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-muted">{t('notInvoice')}</p>
      </article>
    </AccountPage>
  )
}
