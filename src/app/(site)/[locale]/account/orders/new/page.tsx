import config from '@payload-config'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { getPayload } from 'payload'

import { AccountPage } from '@/components/site/account/AccountPage'
import { EmptyState } from '@/components/site/States'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { Button, ButtonLink } from '@/components/ui/Button'
import { FieldError } from '@/components/ui/Field'
import { listPackages } from '@/data/queries'
import { getSessionUser } from '@/data/session'
import { getPublicSettings } from '@/data/settings'
import { familyDiscountCents, priceWithDiscounts } from '@/domain/content/pricing'
import type { LocalizedPage } from '@/i18n/alternates'
import { formatPrice } from '@/i18n/format'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'
import { redirect } from '@/i18n/navigation'

import { placeOrder } from '../actions'

const page: LocalizedPage = { pathname: '/account/orders/new' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Orders.new')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * Order a package: choose one (or arrive with `?package=` from the pricing page), choose the
 * student it is for, press one button. The form is a plain POST to a server action, so it works
 * without JavaScript. Signed-out visitors go to the log-in page first.
 */
export default async function NewOrderPage({
  searchParams,
}: PageProps<'/[locale]/account/orders/new'>) {
  const current = await getLocale()
  const locale = isLocale(current) ? current : DEFAULT_LOCALE
  const user = await getSessionUser()
  if (!user) redirect({ href: '/account/login', locale })

  const t = await getTranslations('Orders.new')
  const home = await getTranslations('Account.home')
  const params = await searchParams
  const wanted = typeof params.package === 'string' ? params.package : ''
  const error = typeof params.error === 'string' ? params.error : ''

  // Read fresh, not from the content cache: the price a customer is about to pay must be current.
  const payload = await getPayload({ config })
  const packages = (await listPackages(payload, locale)).filter(
    (item) => item.active !== false && !item.isPlaceholder && item.priceCents > 0,
  )
  const chosen = packages.find((item) => item.id === wanted)
  const crumbs = [{ label: home('title'), href: '/account' as const }, { label: t('title') }]

  if (!chosen) {
    return (
      <AccountPage page={page} crumbs={crumbs} title={t('title')} lead={t('lead')}>
        <h2 className="mb-5 font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
          {t('choose')}
        </h2>
        {wanted && <FieldError id="order-package-error">{t('unavailable')}</FieldError>}
        {packages.length ? (
          <ul className="mt-4 flex max-w-[44rem] flex-col gap-3">
            {packages.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-mint p-5"
              >
                <span>
                  <span className="block font-display text-xl font-medium">{item.name}</span>
                  <span className="text-muted">
                    {formatPrice(item.priceCents, locale, item.currency)}
                  </span>
                </span>
                <ButtonLink
                  href={{ pathname: '/account/orders/new', query: { package: item.id } }}
                  variant="secondary"
                  size="sm"
                >
                  {t('pick')}
                </ButtonLink>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={t('choose')}
            text={t('none')}
            action={
              <WhatsAppLink variant="primary">
                {(await getTranslations('Shell'))('whatsapp')}
              </WhatsAppLink>
            }
          />
        )}
      </AccountPage>
    )
  }

  const students = await payload.find({
    collection: 'students',
    where: { account: { equals: user!.id }, archived: { not_equals: true } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const { familyDiscount } = await getPublicSettings()
  const price = priceWithDiscounts(chosen.priceCents, {
    familyCents: familyDiscountCents(chosen.priceCents, familyDiscount, students.docs.length),
  })
  const money = (cents: number) => formatPrice(cents, locale, chosen.currency)

  return (
    <AccountPage page={page} crumbs={crumbs} title={t('title')} lead={t('lead')}>
      <form action={placeOrder} className="flex max-w-[34rem] flex-col gap-8">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="package" value={chosen.id} />
        {error && (
          <div role="alert">
            <FieldError id="order-error">
              {t(
                `errors.${['package', 'student'].includes(error) ? error : 'generic'}` as 'errors.generic',
              )}
            </FieldError>
          </div>
        )}
        <div className="flex flex-col gap-2 rounded-card bg-mint p-8">
          <p className="font-display text-2xl font-medium">{chosen.name}</p>
          <p>{t('summary', { minutes: chosen.minutes, days: chosen.validityDays })}</p>
          {price.discountCents > 0 && (
            <p className="text-muted">
              {t('listPrice')} <bdi>{money(price.originalCents)}</bdi> · {t('discount')}{' '}
              <bdi>−{money(price.discountCents)}</bdi>
            </p>
          )}
          <p className="text-xl font-medium">
            {t('total')} : <bdi>{money(price.finalCents)}</bdi>
          </p>
        </div>

        {students.docs.length ? (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 font-medium">{t('student')}</legend>
            {students.docs.map((student, index) => (
              <label
                key={student.id}
                className="flex min-h-11 cursor-pointer items-center gap-3.5 text-[17px]"
              >
                <input
                  type="radio"
                  name="student"
                  value={student.id}
                  defaultChecked={index === 0}
                  required
                  className="size-6 accent-green"
                />
                <span>{student.displayName}</span>
              </label>
            ))}
          </fieldset>
        ) : (
          <EmptyState
            title={t('student')}
            text={t('noStudent')}
            action={<ButtonLink href="/account">{t('addStudent')}</ButtonLink>}
          />
        )}
        {students.docs.length > 0 && (
          <div>
            <Button type="submit">{t('submit')}</Button>
          </div>
        )}
      </form>
    </AccountPage>
  )
}
