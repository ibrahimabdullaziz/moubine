import config from '@payload-config'
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { getPayload } from 'payload'

import { isStaffUser } from '@/access'
import { contentPath, isRoutedCollection } from '@/data/contentPath'
import { isLocale } from '@/i18n/locales'

/**
 * The admin's "Preview" button. Only a logged-in owner or staff member gets draft mode, and the
 * destination is built here from the document, never taken from the query string, so the link
 * cannot send anyone elsewhere. Leave draft mode at /api/preview/exit.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const collection = params.get('collection') ?? ''
  const id = params.get('id')
  const locale = params.get('locale')
  if (!isRoutedCollection(collection) || !id || !isLocale(locale)) {
    return new Response('Bad request', { status: 400 })
  }

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!isStaffUser(user)) return new Response('Forbidden', { status: 403 })

  const doc = await payload.findByID({
    collection,
    id,
    locale,
    fallbackLocale: false,
    draft: true,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
  })
  if (!doc) return new Response('Not found', { status: 404 })

  const path = await contentPath(payload, collection, doc, locale)
  // No slug in this language yet: nothing to show.
  if (!path) return new Response('No address in this language yet', { status: 404 })

  ;(await draftMode()).enable()
  redirect(path)
}
