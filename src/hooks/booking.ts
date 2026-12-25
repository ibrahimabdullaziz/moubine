import { APIError, type CollectionAfterErrorHook, type CollectionBeforeChangeHook } from 'payload'

import { isDuplicate, isSlotTaken, nextPublicSequence } from '@/db/sql'
import { formatPublicNumber, publicNumberYear } from '@/domain/booking/publicNumber'
import { canTransition, type StatusMachine } from '@/domain/booking/status'
import { tIn } from '@/i18n/admin'

/** Refuses any status change outside the graph in src/domain/booking/status.ts. */
export function guardStatus(machine: StatusMachine): CollectionBeforeChangeHook {
  return ({ data, operation, originalDoc, req }) => {
    const from = operation === 'create' ? undefined : (originalDoc?.status as string | undefined)
    const to = (data.status as string | undefined) ?? from
    if (to === undefined) return data
    if (!canTransition(machine, from, to)) {
      const message = tIn(req.i18n?.language, 'errors.statusTransition')
      throw new APIError(`${message} (${from ?? '∅'} → ${to})`, 400, undefined, true)
    }
    return data
  }
}

/**
 * Gives a new booking or order its readable number (`MB-2027-000123`) and keeps it forever:
 * a number typed in an update is ignored.
 */
export const assignPublicNumber: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (operation === 'create') {
    data.number = formatPublicNumber(publicNumberYear(new Date()), await nextPublicSequence(req))
  } else {
    data.number = originalDoc?.number
  }
  return data
}

/**
 * Database refusals shown as a sentence in the panel instead of a raw SQL error: a time already
 * taken (23P01) or a duplicate (23505). The site's server actions use `isSlotTaken` directly.
 */
export const explainConstraintErrors: CollectionAfterErrorHook = ({ error, req }) => {
  const language = req.i18n?.language
  if (isSlotTaken(error)) {
    return {
      status: 409,
      response: { errors: [{ message: tIn(language, 'errors.slotTaken') }] },
    }
  }
  if (isDuplicate(error)) {
    return {
      status: 409,
      response: { errors: [{ message: tIn(language, 'errors.duplicate') }] },
    }
  }
}
