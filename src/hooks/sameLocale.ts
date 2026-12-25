import { isolateObjectProperty, type PayloadRequest } from 'payload'

/**
 * Runs a Local API call inside a hook with a request of its own for the language and context,
 * still in the same transaction. Passing `req` itself to a Local API call rewrites `req.locale`,
 * `req.fallbackLocale` and `req.context`: reading with `locale: 'all'` made the save write
 * nothing, and Payload's bulk update, which saves documents in parallel with one shared `req`,
 * failed for every document but one while another document's hook held `locale: 'all'`.
 */
export async function keepRequestLocale<T>(
  req: PayloadRequest,
  call: (own: PayloadRequest) => Promise<T>,
): Promise<T> {
  return call(isolateObjectProperty(req, ['locale', 'fallbackLocale', 'context']))
}
