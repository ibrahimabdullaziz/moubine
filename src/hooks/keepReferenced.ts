import { APIError, type CollectionBeforeDeleteHook, type CollectionSlug } from 'payload'

import { tIn, type AdminKey } from '@/i18n/admin'

import { keepRequestLocale } from './sameLocale'

export type Reference = { collection: string; field: string }

/**
 * Refuses to delete a record other records point at. Postgres would otherwise empty their link
 * (`ON DELETE SET NULL`): a session without its teacher, a balance without its student.
 * A collection not registered yet is skipped.
 */
export function keepWhenReferenced(
  references: readonly Reference[],
  message: AdminKey,
): CollectionBeforeDeleteHook {
  return async ({ id, req }) => {
    for (const { collection, field } of references) {
      if (!(collection in req.payload.collections)) continue
      const { totalDocs } = await keepRequestLocale(req, (own) =>
        req.payload.count({
          collection: collection as CollectionSlug,
          where: { [field]: { equals: id } },
          overrideAccess: true,
          req: own,
        }),
      )
      if (totalDocs > 0) throw new APIError(tIn(req.i18n?.language, message), 400, undefined, true)
    }
  }
}
