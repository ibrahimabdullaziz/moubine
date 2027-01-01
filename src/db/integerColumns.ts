import type { PostgresAdapter } from '@payloadcms/db-postgres'

type SchemaHook = NonNullable<
  Parameters<typeof import('@payloadcms/db-postgres').postgresAdapter>[0]['beforeSchemaInit']
>[number]

/**
 * Number fields are `numeric` columns in Payload's Postgres schema. Money in cents, minutes and
 * days are whole numbers, so these columns become `integer` and can never hold a fraction of a
 * cent. Fractions are refused before that by `integerField` (Postgres would silently round them).
 * Listed by column name, in any table (array tables included); versions tables get the
 * `version_` prefix and are matched too.
 */
export const INTEGER_COLUMNS = [
  'price_cents',
  'minutes',
  'validity_days',
  'lesson_minutes',
  'duration_minutes',
  'order',
  'amount_cents',
  'list_price_cents',
  'discount_cents',
  'refunded_cents',
  'delta_minutes',
  'capacity',
  'birth_year',
  'year',
  'max_uses',
  'discount_value',
  'pricing_family_discount_percent',
  'pricing_family_discount_from',
  'legal_notice_version',
  'terms_version',
  'privacy_version',
  'booking_step_minutes',
  'booking_buffer_minutes',
  'booking_min_notice_hours',
  'booking_horizon_days',
  'booking_refund_grace_days',
] as const

export const integerColumns: SchemaHook = ({ adapter, schema }) => {
  const names = new Set<string>(INTEGER_COLUMNS.flatMap((name) => [name, `version_${name}`]))
  for (const table of Object.values((adapter as PostgresAdapter).rawTables)) {
    for (const column of Object.values(table.columns)) {
      if (column.type === 'numeric' && names.has(column.name)) {
        ;(column as { type: string }).type = 'integer'
      }
    }
  }
  return schema
}
