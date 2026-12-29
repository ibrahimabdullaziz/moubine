import { z } from 'zod'

const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const required = <T extends z.ZodType>(schema: T) => z.preprocess(blankToUndefined, schema)
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(blankToUndefined, schema.optional())

export const R2_KEYS = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_PUBLIC_BUCKET',
  'R2_PRIVATE_BUCKET',
  'NEXT_PUBLIC_MEDIA_URL',
] as const

// Vars marked optional are not used yet. Make each one required in the plan that starts using it.
const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    // Where this copy runs. `pnpm seed` refuses `production`, and refuses any NODE_ENV=production
    // build that does not say `staging`.
    APP_ENV: optional(z.enum(['development', 'staging', 'production'])),

    DATABASE_URL: required(
      z
        .string({ error: 'is missing' })
        .regex(/^postgres(ql)?:\/\//, 'must start with postgres:// or postgresql://'),
    ),
    PAYLOAD_SECRET: required(
      z.string({ error: 'is missing' }).min(32, 'must be at least 32 characters'),
    ),
    NEXT_PUBLIC_SITE_URL: required(
      z.url({ error: 'is missing or not a full URL like http://localhost:3000' }),
    ),

    EMAIL_FROM: required(z.email({ error: 'is missing or not an email address' })),
    RESEND_API_KEY: optional(z.string()),
    SMTP_HOST: optional(z.string()),
    SMTP_PORT: optional(z.coerce.number().int().positive()),
    // Where contact-form messages are e-mailed. Empty: they are only saved in the admin panel.
    CONTACT_INBOX_EMAIL: optional(z.email({ error: 'is not an email address' })),

    R2_ACCOUNT_ID: optional(z.string()),
    R2_ACCESS_KEY_ID: optional(z.string()),
    R2_SECRET_ACCESS_KEY: optional(z.string()),
    R2_PUBLIC_BUCKET: optional(z.string()),
    R2_PRIVATE_BUCKET: optional(z.string()),
    NEXT_PUBLIC_MEDIA_URL: optional(z.url()),

    TURNSTILE_SECRET_KEY: optional(z.string()),
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: optional(z.string()),

    WHATSAPP_PHONE_NUMBER_ID: optional(z.string()),
    WHATSAPP_ACCESS_TOKEN: optional(z.string()),
    WHATSAPP_WEBHOOK_SECRET: optional(z.string()),

    // Demo accounts made by `pnpm seed` (one per role), on development and staging only.
    SEED_DEMO_PASSWORD: optional(z.string().min(12, 'must be at least 12 characters')),
  })
  .superRefine((env, ctx) => {
    // R2 is all or nothing: half a config would silently store files on local disk.
    const set = R2_KEYS.filter((key) => env[key] !== undefined)
    if (set.length === 0 || set.length === R2_KEYS.length) return
    for (const key of R2_KEYS) {
      if (env[key] === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: 'is missing: set every R2_ variable and NEXT_PUBLIC_MEDIA_URL, or none of them',
        })
      }
    }
  })

export type Env = z.infer<typeof schema>

export class EnvError extends Error {
  constructor(readonly problems: string[]) {
    super(
      [
        'Invalid environment variables:',
        ...problems.map((problem) => `  - ${problem}`),
        'Copy .env.example to .env and fill in the values above.',
      ].join('\n'),
    )
    this.name = 'EnvError'
  }
}

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source)
  if (result.success) return result.data

  const problems = result.error.issues.map(
    (issue) => `${issue.path.join('.') || 'env'} ${issue.message}`,
  )
  throw new EnvError(problems)
}
