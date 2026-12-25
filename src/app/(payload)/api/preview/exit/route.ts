import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'

/** Leaves draft mode and returns to a page of this site (`?path=/cours`), the home page otherwise. */
export async function GET(request: NextRequest) {
  ;(await draftMode()).disable()
  const path = request.nextUrl.searchParams.get('path') ?? '/'
  // Same-site paths only: `//evil.example` or `https://…` would leave the site.
  redirect(path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\') ? path : '/')
}
