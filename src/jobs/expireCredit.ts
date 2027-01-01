import type { TaskConfig } from 'payload'

import { expireLots } from '@/domain/credit/ledger'

/**
 * Every night at 03:00 UTC: ends the lots whose date has passed and takes what is left off the
 * balance. Run by `pnpm worker`. Safe to run more than once, and a night missed is caught up the
 * next one (it looks at every lot past its date, not only yesterday's).
 */
export const expireCreditTask: TaskConfig<{
  input: Record<string, never>
  output: { ended: number }
}> = {
  slug: 'expire-credit-lots',
  schedule: [{ cron: '0 3 * * *', queue: 'nightly' }],
  handler: async ({ req }) => {
    const ended = await expireLots(req.payload, new Date())
    return { output: { ended } }
  },
}
