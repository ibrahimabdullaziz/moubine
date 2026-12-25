import { getPayload } from 'payload'

import { env } from '../env'
import config from '../payload.config'

import { seedRefusal } from './guard'
import { clearPlaceholders } from './seed'

/** `pnpm seed:clear`: deletes the starter content only (isPlaceholder and demo accounts). */
const refusal = seedRefusal(env)
if (refusal) {
  console.error(`Seed clear refused: ${refusal}.`)
  process.exit(1)
}

const payload = await getPayload({ config })
const report = await clearPlaceholders(payload)
payload.logger.info(`Deleted: ${JSON.stringify(report.deleted)}`)
for (const kept of report.kept) {
  payload.logger.warn(`Kept ${kept.collection} ${kept.id}: ${kept.reason}`)
}
process.exit(0)
