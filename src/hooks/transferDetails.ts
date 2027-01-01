import type { GlobalAfterChangeHook } from 'payload'

import { writeAudit } from '@/audit/writeAudit'
import { tIn } from '@/i18n/admin'

const FIELDS = ['accountHolder', 'bankName', 'iban', 'bic', 'transferNote'] as const

/**
 * The bank details on the order page are what a customer pays to, so a change to them is the
 * kind of change a thief would make. It is allowed to the owner only (field access on the
 * settings), written to the audit log with the names of the fields that changed (never the
 * values), and the owners get an e-mail so a change they did not make is noticed.
 */
export const watchTransferDetails: GlobalAfterChangeHook = async ({ doc, previousDoc, req }) => {
  const before = (previousDoc?.bankTransfer ?? {}) as Record<string, unknown>
  const after = (doc?.bankTransfer ?? {}) as Record<string, unknown>
  const changed = FIELDS.filter((field) => (before[field] ?? '') !== (after[field] ?? ''))
  if (!changed.length) return doc

  await writeAudit(req, {
    action: 'settings.transfer_changed',
    entity: 'settings',
    entityId: 'settings',
    changes: { fields: changed },
  })

  try {
    const owners = await req.payload.find({
      collection: 'users',
      where: { role: { equals: 'owner' } },
      limit: 20,
      depth: 0,
      overrideAccess: true,
      req,
    })
    for (const owner of owners.docs) {
      const language = owner.preferredLanguage
      await req.payload.sendEmail({
        to: owner.email,
        subject: tIn(language, 'transferAlert.subject'),
        text: tIn(language, 'transferAlert.text'),
      })
    }
  } catch (error) {
    // The change is already saved and audited; a mail problem must not undo it.
    console.error('transfer alert failed', error instanceof Error ? error.name : 'unknown')
  }
  return doc
}
