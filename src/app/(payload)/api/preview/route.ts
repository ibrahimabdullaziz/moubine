import config from '@payload-config'
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { getPayload } from 'payload'

import { isStaffUser } from '@/access'
import { contentPath, isRoutedCollection } from '@/data/contentPath'
import { tIn, type AdminKey } from '@/i18n/admin'
import { isLocale } from '@/i18n/locales'

/**
 * The admin's "Preview" button. Only a logged-in owner or staff member gets draft mode, and the
 * destination is built here from the document, never taken from the query string, so the link
 * cannot send anyone elsewhere. Leave draft mode at /api/preview/exit.
 */
export async function GET(request: NextRequest) {
  // In the panel's language (Payload keeps it in this cookie), plain text for the editor.
  const language = request.cookies.get('payload-lng')?.value
  const fail = (key: AdminKey, status: number) =>
    new Response(tIn(language, key), {
      status,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  const params = request.nextUrl.searchParams
  const collection = params.get('collection') ?? ''
  const id = params.get('id')
  const locale = params.get('locale')
  if (!isRoutedCollection(collection) || !id || !isLocale(locale)) {
    return fail('errors.previewBadLink', 400)
  }

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!isStaffUser(user)) return fail('errors.previewForbidden', 403)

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
  if (!doc) return fail('errors.previewNotFound', 404)

  const path = await contentPath(payload, collection, doc, locale)
  if (!path) return fail('errors.previewNoAddress', 404)

  ;(await draftMode()).enable()
  redirect(path)
}
