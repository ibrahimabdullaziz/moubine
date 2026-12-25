import type { PayloadRequest } from 'payload'

/**
 * Runs a Local API read inside a hook and puts the request's language and context back
 * afterwards. Passing `req` (to stay in the same transaction) to a Local API call rewrites
 * `req.locale`, `req.fallbackLocale` and `req.context` for the rest of the save: without this,
 * reading a document with `locale: 'all'` in a beforeChange hook made the save write nothing, and
 * a value put in `context` before the read was gone in afterChange.
 */
export async function keepRequestLocale<T>(
  req: PayloadRequest,
  read: () => Promise<T>,
): Promise<T> {
  const { context, locale, fallbackLocale } = req
  try {
    return await read()
  } finally {
    req.locale = locale
    req.fallbackLocale = fallbackLocale
    req.context = context
  }
}
