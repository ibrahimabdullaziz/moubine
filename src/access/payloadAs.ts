import type { Payload } from 'payload'

type ScopedMethod =
  'find' | 'findByID' | 'count' | 'create' | 'update' | 'delete' | 'findGlobal' | 'updateGlobal'

type User = NonNullable<Parameters<Payload['find']>[0]['user']>

/**
 * The Local API skips access control unless told otherwise, even when given a user.
 * Use this whenever the server acts for a visitor or a logged-in user: every call runs
 * with that user's permissions. Pass `null` for an anonymous visitor.
 *
 *   const asUser = payloadAs(payload, req.user)
 *   await asUser.find({ collection: 'users' })
 */
export function payloadAs(payload: Payload, user: User | null) {
  const scope = { overrideAccess: false, user: user ?? undefined }

  function scoped<K extends ScopedMethod>(method: K): Payload[K] {
    const call = payload[method] as (args: object) => unknown
    // `scope` goes last so a caller cannot switch access control back off.
    return ((args: object) => call.call(payload, { ...args, ...scope })) as unknown as Payload[K]
  }

  return {
    find: scoped('find'),
    findByID: scoped('findByID'),
    count: scoped('count'),
    create: scoped('create'),
    update: scoped('update'),
    delete: scoped('delete'),
    findGlobal: scoped('findGlobal'),
    updateGlobal: scoped('updateGlobal'),
  }
}
