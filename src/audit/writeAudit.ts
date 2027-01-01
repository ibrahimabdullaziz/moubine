import type { CollectionSlug, GlobalSlug, PayloadRequest } from 'payload'

import type { AuditAction } from '@/collections/AuditLog'

export interface AuditEntry {
  action: AuditAction
  entity: CollectionSlug | GlobalSlug
  entityId: string
  changes?: Record<string, unknown>
}

/**
 * Appends one row to the audit log. Pass the hook's `req` so the row is written in the same
 * transaction as the change it describes: if the change rolls back, so does the row.
 * No phone numbers, emails or tokens in `changes`.
 */
export async function writeAudit(req: PayloadRequest, entry: AuditEntry): Promise<void> {
  const actor = req.user?.collection === 'users' ? req.user : undefined
  await req.payload.create({
    collection: 'audit-log',
    data: {
      ...entry,
      actor: actor?.id,
      actorRole: actor?.role ?? 'system',
    },
    overrideAccess: true,
    req,
  })
}
