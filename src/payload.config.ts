import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { resendAdapter } from '@payloadcms/email-resend'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig, type EmailAdapter } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Media } from './collections/Media'
import { Users } from './collections/Users'
import { env } from './env'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const emailDefaults = { defaultFromAddress: env.EMAIL_FROM, defaultFromName: 'Moubine Institut' }

function emailAdapter(): EmailAdapter | Promise<EmailAdapter> | undefined {
  if (env.RESEND_API_KEY) return resendAdapter({ ...emailDefaults, apiKey: env.RESEND_API_KEY })
  if (env.SMTP_HOST) {
    return nodemailerAdapter({
      ...emailDefaults,
      transportOptions: { host: env.SMTP_HOST, port: env.SMTP_PORT ?? 1025, secure: false },
    })
  }
  return undefined
}

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media],
  editor: lexicalEditor(),
  email: emailAdapter(),
  graphQL: { disable: true },
  secret: env.PAYLOAD_SECRET,
  serverURL: env.NEXT_PUBLIC_SITE_URL,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: env.DATABASE_URL,
    },
    idType: 'uuid',
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  plugins: [],
})
