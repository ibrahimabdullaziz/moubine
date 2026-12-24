import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { resendAdapter } from '@payloadcms/email-resend'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { ar } from '@payloadcms/translations/languages/ar'
import { en } from '@payloadcms/translations/languages/en'
import { fr } from '@payloadcms/translations/languages/fr'
import path from 'path'
import { buildConfig, type EmailAdapter } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { AuditLog } from './collections/AuditLog'
import { Media } from './collections/Media'
import { PrivateFiles } from './collections/PrivateFiles'
import { Users } from './collections/Users'
import { env } from './env'
import { Settings } from './globals/Settings'
import { WhatsAppTemplates } from './globals/WhatsAppTemplates'
import { t } from './i18n/admin'
import { DEFAULT_LOCALE, LOCALES } from './i18n/locales'
import { storagePlugins } from './storage'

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
  // Panel language: the client picks French or Arabic from their account menu.
  i18n: {
    supportedLanguages: { fr, ar, en },
    fallbackLanguage: 'fr',
  },
  // Content languages, the same as the site's. The panel falls back to French so editors see
  // something while translating; the public site reads with `siteRead()` and never falls back.
  localization: {
    locales: LOCALES.map((code) => ({ code, label: t(`locales.${code}`), rtl: code === 'ar' })),
    defaultLocale: DEFAULT_LOCALE,
    fallback: true,
  },
  // Order sets the sidebar: content, sales, people, then settings.
  collections: [Media, PrivateFiles, Users, AuditLog],
  globals: [Settings, WhatsAppTemplates],
  editor: lexicalEditor(),
  email: emailAdapter(),
  graphQL: { disable: true },
  secret: env.PAYLOAD_SECRET,
  serverURL: env.NEXT_PUBLIC_SITE_URL,
  upload: {
    limits: { fileSize: 10 * 1024 * 1024 },
  },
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
  plugins: [...storagePlugins(env)],
})
