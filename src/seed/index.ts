import { getPayload } from 'payload'

import { env } from '../env'
import config from '../payload.config'

import { seedRefusal } from './guard'
import { seed } from './seed'

/** `pnpm seed`: the starter content of plan 09. Running it twice adds nothing. */
const refusal = seedRefusal(env)
if (refusal) {
  console.error(`Seed refused: ${refusal}.`)
  process.exit(1)
}

const payload = await getPayload({ config })
const report = await seed(payload, { demoPassword: env.SEED_DEMO_PASSWORD })
payload.logger.info(`Seed created: ${JSON.stringify(report.created)}`)
payload.logger.info(`Seed already there: ${JSON.stringify(report.skipped)}`)
process.exit(0)
