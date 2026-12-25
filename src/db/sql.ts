import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { PayloadRequest } from 'payload'

/**
 * The Drizzle connection of the request's transaction, or the shared pool outside one.
 * Raw SQL in a hook or a domain function must use this, never the pool directly, so it commits
 * or rolls back with the Payload writes around it.
 */
export async function dbFor(req: PayloadRequest) {
  const adapter = req.payload.db as unknown as PostgresAdapter
  const id = req.transactionID ? await req.transactionID : undefined
  return (id && adapter.sessions?.[id]?.db) || adapter.drizzle
}

/** Next value of the sequence shared by booking and order numbers (see the plan 08 migration). */
export async function nextPublicSequence(req: PayloadRequest): Promise<number> {
  const db = await dbFor(req)
  const result = await db.execute(sql`SELECT nextval('public_number_seq') AS value`)
  return Number((result.rows[0] as { value: string | number }).value)
}

/** The PostgreSQL error code behind an error, looking through Drizzle and Payload wrappers. */
export function pgErrorCode(error: unknown): string | undefined {
  let current: unknown = error
  for (let depth = 0; current && depth < 6; depth++) {
    const code = (current as { code?: unknown }).code
    if (typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code)) return code
    current = (current as { cause?: unknown }).cause
  }
  return undefined
}

/** Two sessions of one teacher overlapping: the exclusion constraint refused the second. */
export const isSlotTaken = (error: unknown) => pgErrorCode(error) === '23P01'

/**
 * Payload turns a unique violation (23505) into a ValidationError and drops the cause; its
 * entries carry `tableName`, which field validation errors never do.
 */
function isPayloadUniqueError(error: unknown): boolean {
  const { name, data } = (error ?? {}) as { name?: unknown; data?: { errors?: unknown } }
  return (
    name === 'ValidationError' &&
    Array.isArray(data?.errors) &&
    data.errors.some((entry) => typeof entry === 'object' && entry !== null && 'tableName' in entry)
  )
}

/** A unique index refused a duplicate (same student twice in a session, same debit twice). */
export const isDuplicate = (error: unknown) =>
  pgErrorCode(error) === '23505' || isPayloadUniqueError(error)
