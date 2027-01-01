import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'
import { COLORS } from '@/design/colors'
import { env } from '@/env'
import { localizedPath } from '@/i18n/alternates'
import { DEFAULT_LOCALE, directionOf, isLocale, type Locale } from '@/i18n/locales'

const catalogs = { fr: fr.Account.mail, ar: ar.Account.mail, en: en.Account.mail }

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

/**
 * The e-mail that confirms an address or lets someone choose a new password, in the language the
 * person picked at sign-up. The button opens a page of this site (not the admin panel) with the
 * token; the page asks the person to press a button before anything changes. Plain HTML with
 * inline styles, because mail programs ignore the rest.
 */
export function accountMail(
  kind: 'verify' | 'reset',
  user?: { preferredLanguage?: string | null } | null,
  token?: string,
): { subject: string; html: string } {
  const locale: Locale = isLocale(user?.preferredLanguage) ? user.preferredLanguage : DEFAULT_LOCALE
  const text = catalogs[locale][kind]
  const path = localizedPath(kind === 'verify' ? '/account/verify' : '/account/reset', locale)
  const link = `${env.NEXT_PUBLIC_SITE_URL}${path}?token=${encodeURIComponent(token ?? '')}`

  const html = `<!doctype html>
<html lang="${locale}" dir="${directionOf(locale)}">
<body style="margin:0;padding:24px;background:${COLORS.paper};font-family:Arial,sans-serif;color:${COLORS.green};">
<div style="max-width:520px;margin:0 auto;background:${COLORS.mint};border-radius:16px;padding:32px;">
<h1 style="font-size:22px;margin:0 0 16px;">${escapeHtml(text.title)}</h1>
<p style="font-size:16px;line-height:1.6;margin:0 0 24px;">${escapeHtml(text.intro)}</p>
<p style="margin:0 0 24px;"><a href="${escapeHtml(link)}" style="display:inline-block;background:${COLORS.green};color:${COLORS.paper};text-decoration:none;padding:14px 28px;border-radius:999px;font-size:16px;">${escapeHtml(text.button)}</a></p>
<p style="font-size:14px;line-height:1.6;color:${COLORS.green};opacity:0.75;margin:0;">${escapeHtml(text.ignore)}</p>
</div>
</body>
</html>`
  return { subject: text.subject, html }
}
