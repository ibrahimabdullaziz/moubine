'use client'

import { useEffect } from 'react'

import { cleanFrom } from '@/domain/content/contact'
import { buildWhatsAppUrl } from '@/domain/messages/whatsapp'

/**
 * Adds the page the visitor came from (`/contact?from=Cours de tajwid`) to the typed WhatsApp
 * message. The page stays static and its link already works: this only improves the link after
 * the page loads, so a visitor without JavaScript still gets the plain message.
 */
export function WhatsAppFrom({ phone, template }: { phone: string | null; template: string }) {
  useEffect(() => {
    const page = cleanFrom(new URLSearchParams(window.location.search).get('from'))
    if (!page) return
    const link = document.querySelector<HTMLAnchorElement>('a[data-contact-whatsapp]')
    if (link) link.href = buildWhatsAppUrl(phone, template, { page })
  }, [phone, template])

  return null
}
