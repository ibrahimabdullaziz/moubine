import type { TaskConfig } from 'payload'

import { expireStaleOrders } from '@/domain/orders/orders'

/**
 * Every night at 03:10 UTC: cancels orders still waiting for a payment after 5 days. Run by
 * `pnpm worker`. The reminder after 2 days is a WhatsApp message and comes with plan 24.
 */
export const expireOrdersTask: TaskConfig<{
  input: Record<string, never>
  output: { cancelled: number }
}> = {
  slug: 'expire-stale-orders',
  schedule: [{ cron: '10 3 * * *', queue: 'nightly' }],
  handler: async ({ req }) => {
    const cancelled = await expireStaleOrders(req.payload, new Date())
    return { output: { cancelled } }
  },
}
