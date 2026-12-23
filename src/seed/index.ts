import { getPayload } from 'payload'

import config from '../payload.config'

const payload = await getPayload({ config })

// Plan 09 fills this with the starter data.
payload.logger.info('Seed: nothing to insert yet.')

process.exit(0)
