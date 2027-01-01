import type { Order } from '@/payload-types'

/**
 * What every way of paying looks like to the rest of the system. Whichever provider takes the
 * money, the order becomes paid through `markOrderPaid` (src/domain/orders/orders.ts) and nowhere
 * else, so adding a card provider later changes this folder and not the booking or the credit.
 * Only `manual` exists today: the order page shows the bank details and the team confirms on the
 * bank account itself.
 */
export type PaymentStart = { kind: 'instructions' } | { kind: 'redirect'; url: string }

export type PaymentEvent = {
  orderNumber: string
  /** The provider's own reference for the payment, written on the order. */
  reference: string
  outcome: 'paid' | 'failed'
}

export type ProviderRefund = { ok: true; reference: string } | { ok: false; reason: string }

export interface PaymentProvider {
  id: 'manual' | 'stripe' | 'paymob'
  start(order: Pick<Order, 'id' | 'number' | 'amountCents' | 'currency'>): Promise<PaymentStart>
  handleWebhook?(request: Request): Promise<PaymentEvent>
  refund?(order: Pick<Order, 'id' | 'number'>, amountCents: number): Promise<ProviderRefund>
}

/** Bank transfer: nothing to start, the page shows the instructions. The team confirms by hand. */
export const manualProvider: PaymentProvider = {
  id: 'manual',
  start: async () => ({ kind: 'instructions' }),
}

export const PROVIDERS: Record<PaymentProvider['id'], PaymentProvider | undefined> = {
  manual: manualProvider,
  stripe: undefined,
  paymob: undefined,
}
