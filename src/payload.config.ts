import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { resendAdapter } from '@payloadcms/email-resend'
import { ar } from '@payloadcms/translations/languages/ar'
import { en } from '@payloadcms/translations/languages/en'
import { fr } from '@payloadcms/translations/languages/fr'
import path from 'path'
import { buildConfig, type EmailAdapter } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { AuditLog } from './collections/AuditLog'
import { AvailabilityExceptions, AvailabilityRules } from './collections/booking/Availability'
import { Bookings } from './collections/booking/Bookings'
import { CreditLedger, CreditLots, Orders } from './collections/booking/Orders'
import { StudentLetters, Students } from './collections/booking/People'
import { MessageLog, SessionNotes } from './collections/booking/Records'
import { Cohorts, Sessions } from './collections/booking/Sessions'
import { expireCreditTask } from './jobs/expireCredit'
import { expireOrdersTask } from './jobs/expireOrders'
import { Courses } from './collections/Courses'
import { Documents } from './collections/Documents'
import { Faqs } from './collections/Faqs'
import { Letters } from './collections/Letters'
import { Media } from './collections/Media'
import { Packages } from './collections/Packages'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { PrivateFiles } from './collections/PrivateFiles'
import { Redirects } from './collections/Redirects'
import { Resources } from './collections/Resources'
import { Subjects } from './collections/Subjects'
import { ContactMessages } from './collections/ContactMessages'
import { Coupons } from './collections/Coupons'
import { NewsletterSubscribers } from './collections/NewsletterSubscribers'
import { Teachers } from './collections/Teachers'
import { Testimonials } from './collections/Testimonials'
import { Users } from './collections/Users'
import { integerColumns } from './db/integerColumns'
import { env } from './env'
import { About } from './globals/About'
import { Home } from './globals/Home'
import { Legal } from './globals/Legal'
import { Pricing } from './globals/Pricing'
import { Settings } from './globals/Settings'
import { WhatsAppTemplates } from './globals/WhatsAppTemplates'
import { contentEditor } from './blocks/richText'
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
    components: {
      // Starter content left from `pnpm seed` (plan 09).
      beforeDashboard: ['/components/admin/PlaceholderBanner#PlaceholderBanner'],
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
  collections: [
    // Daily work first: bookings, then content, sales, people, settings.
    Bookings,
    Sessions,
    AvailabilityRules,
    AvailabilityExceptions,
    Cohorts,
    MessageLog,
    Courses,
    Subjects,
    Teachers,
    Coupons,
    ContactMessages,
    NewsletterSubscribers,
    Posts,
    Pages,
    Faqs,
    Resources,
    Testimonials,
    Letters,
    Media,
    Documents,
    Orders,
    CreditLedger,
    CreditLots,
    Packages,
    Students,
    StudentLetters,
    SessionNotes,
    PrivateFiles,
    Users,
    Redirects,
    AuditLog,
  ],
  globals: [Home, About, Pricing, Legal, Settings, WhatsAppTemplates],
  // Scheduled work, run by `pnpm worker` (plan 20: credit expiry; plan 24 adds the reminders).
  jobs: { tasks: [expireCreditTask, expireOrdersTask] },
  editor: contentEditor,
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
    beforeSchemaInit: [integerColumns],
  }),
  sharp,
  plugins: [...storagePlugins(env)],
})
