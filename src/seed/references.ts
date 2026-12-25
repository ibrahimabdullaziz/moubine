import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

type Db = PostgresAdapter['drizzle']
type Row = Record<string, unknown>

/** Payload's table for a collection slug: `availability-rules` -> `availability_rules`. */
export const tableOf = (slug: string) => slug.replace(/-/g, '_')

async function foreignKeysTo(db: Db, table: string) {
  const result = await db.execute(sql`
    SELECT referencing.relname AS "table", attribute.attname AS "column"
    FROM pg_constraint constraint_
    JOIN pg_class referencing ON referencing.oid = constraint_.conrelid
    JOIN pg_attribute attribute
      ON attribute.attrelid = constraint_.conrelid AND attribute.attnum = constraint_.conkey[1]
    WHERE constraint_.contype = 'f'
      AND constraint_.confrelid = to_regclass(${table})
      AND array_length(constraint_.conkey, 1) = 1
  `)
  return result.rows as { table: string; column: string }[]
}

async function parentOf(db: Db, table: string, row: Row) {
  for (const column of ['_parent_id', 'parent_id']) {
    if (!(column in row)) continue
    const result = await db.execute(sql`
      SELECT parent.relname AS "table"
      FROM pg_constraint constraint_
      JOIN pg_class parent ON parent.oid = constraint_.confrelid
      JOIN pg_attribute attribute
        ON attribute.attrelid = constraint_.conrelid AND attribute.attnum = constraint_.conkey[1]
      WHERE constraint_.contype = 'f'
        AND constraint_.conrelid = to_regclass(${table})
        AND attribute.attname = ${column}
    `)
    const parent = (result.rows[0] as { table?: string } | undefined)?.table
    if (parent) return { table: parent, id: row[column] }
  }
  return null
}

async function rowOf(db: Db, table: string, id: unknown): Promise<Row | undefined> {
  const result = await db.execute(
    sql`SELECT * FROM ${sql.identifier(table)} WHERE "id" = ${id} LIMIT 1`,
  )
  return result.rows[0] as Row | undefined
}

/**
 * The records (other than `target` itself and other placeholders) that point at `target`,
 * through any foreign key: a column, a `_rels` row, a block or array row. Deleting `target`
 * would empty or remove those links (`SET NULL` or `CASCADE`), changing a real record.
 * Version history and Payload's own tables (`_x_v`, `payload_*`) do not count.
 */
export async function realReferences(
  payload: Payload,
  target: { table: string; id: string },
): Promise<string[]> {
  const db = (payload.db as unknown as PostgresAdapter).drizzle
  const found = new Set<string>()

  for (const { table, column } of await foreignKeysTo(db, target.table)) {
    if (table.startsWith('_') || table.startsWith('payload_')) continue
    const result = await db.execute(
      sql`SELECT * FROM ${sql.identifier(table)} WHERE ${sql.identifier(column)} = ${target.id}`,
    )
    for (const row of result.rows as Row[]) {
      // Climb from a child row (locale, rel, block, array) to the record that owns it.
      let owner: { table: string; row: Row } | null = { table, row }
      while (owner && !('is_placeholder' in owner.row)) {
        const parent = await parentOf(db, owner.table, owner.row)
        if (!parent) break
        if (parent.table === target.table && parent.id === target.id) {
          owner = null // a child row of the target itself
          break
        }
        const parentRow = await rowOf(db, parent.table, parent.id)
        owner = parentRow ? { table: parent.table, row: parentRow } : null
      }
      if (!owner || owner.row.is_placeholder === true) continue
      found.add(`${owner.table}:${String(owner.row.id)}`)
    }
  }
  return [...found]
}
