'use server'

import config from '@payload-config'
import { unstable_rethrow } from 'next/navigation'
import { getPayload } from 'payload'

import { getSessionUser } from '@/data/session'
import { getPublicSettings } from '@/data/settings'
import { withTransaction } from '@/db/transaction'
import { createOrder } from '@/domain/orders/orders'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'
import { redirect } from '@/i18n/navigation'

/**
 * Places an order for a package. The account is the signed-in one (never a field of the form),
 * and the student must belong to it. On success the customer goes to the order page; on a
 * refusal back to the form with the reason in the address.
 */
export async function placeOrder(formData: FormData): Promise<void> {
  const raw = Object.fromEntries(formData)
  const locale = isLocale(raw.locale) ? raw.locale : DEFAULT_LOCALE
  const user = await getSessionUser()
  if (!user) redirect({ href: '/account/login', locale })

  const packageId = String(raw.package ?? '')
  const studentId = String(raw.student ?? '')
  const back = (error: string) =>
    redirect({
      href: { pathname: '/account/orders/new', query: { package: packageId, error } },
      locale,
    })
  if (!packageId) back('package')
  if (!studentId) back('student')

  let number: string
  try {
    const payload = await getPayload({ config })
    const { familyDiscount } = await getPublicSettings()
    const result = await withTransaction(payload, (req) =>
      createOrder(req, { accountId: user!.id, studentId, packageId, family: familyDiscount }),
    )
    if (!result.ok) return back(result.reason)
    number = result.number
  } catch (error) {
    unstable_rethrow(error)
    console.error('place order failed', error instanceof Error ? error.name : 'unknown')
    return back('generic')
  }
  redirect({ href: { pathname: '/account/orders/[number]', params: { number } }, locale })
}
