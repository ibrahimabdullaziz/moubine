import { env } from '@/env'

/**
 * Cloudflare Turnstile: the anti-spam check on the contact form. With no secret key set (local
 * work, before the account exists) the check is skipped and the hidden field and the hourly limit
 * still apply. Set both keys before launch (.env.example).
 */
export function turnstileEnabled(): boolean {
  return Boolean(env.TURNSTILE_SECRET_KEY && env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
}

export async function verifyTurnstile(token: unknown): Promise<boolean> {
  if (!turnstileEnabled()) return true
  if (typeof token !== 'string' || token === '') return false
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY!, response: token }),
      signal: AbortSignal.timeout(5000),
    })
    const result = (await response.json()) as { success?: boolean }
    return result.success === true
  } catch {
    // Cloudflare unreachable: refuse, the visitor is told to retry or use WhatsApp.
    return false
  }
}
