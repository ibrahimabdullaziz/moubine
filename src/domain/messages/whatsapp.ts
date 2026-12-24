import { isE164 } from '@/domain/people/contact'

/**
 * Builds a `wa.me` link: it opens a chat with the message typed in, nothing more. It does not
 * send the message, start a call or attach a file. Only `WhatsAppLink` calls this.
 *
 * `template` is the message in the visitor's language with `{name}` placeholders, filled from
 * `data`. A placeholder without a value stays visible, so a missing field is noticed instead of
 * sending an empty gap. With no number (`null`), WhatsApp lets the visitor pick the contact:
 * used only while the institute's number is not set in the admin panel.
 */
export function buildWhatsAppUrl(
  phone: string | null | undefined,
  template = '',
  data: Record<string, string | number> = {},
): string {
  if (phone && !isE164(phone)) throw new Error('WhatsApp number must be in E.164 format')

  const text = template.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    key in data ? String(data[key]) : placeholder,
  )
  const base = `https://wa.me/${phone ? phone.slice(1) : ''}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}
