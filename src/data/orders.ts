import config from '@payload-config'
import { getPayload } from 'payload'

import type { Locale } from '@/i18n/locales'
import type { Order, Student } from '@/payload-types'

/**
 * One order of one account, or null: an order that is not yours is treated like one that does
 * not exist (the page answers 404, never "forbidden"). `number` is the public MB- number.
 */
export async function getOwnOrder(
  number: string,
  accountId: string,
): Promise<(Order & { studentDoc: Student | null }) | null> {
  const payload = await getPayload({ config })
  const found = await payload.find({
    collection: 'orders',
    where: { number: { equals: number }, account: { equals: accountId } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const order = found.docs[0]
  if (!order) return null
  return { ...order, studentDoc: typeof order.student === 'object' ? order.student : null }
}

/** The bank details in the language of the page, for a signed-in customer's order page only. */
export async function getTransferDetails(locale: Locale) {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({
    slug: 'settings',
    locale,
    fallbackLocale: 'fr',
    depth: 0,
    overrideAccess: true,
  })
  const bank = settings.bankTransfer ?? {}
  const details = {
    holder: bank.accountHolder?.trim() || null,
    bank: bank.bankName?.trim() || null,
    iban: bank.iban?.trim() || null,
    bic: bank.bic?.trim() || null,
    note: bank.transferNote?.trim() || null,
  }
  return details.iban || details.holder ? details : null
}
