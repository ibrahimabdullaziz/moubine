'use server'

import config from '@payload-config'
import { getPayload } from 'payload'

import {
  isContactRateLimited,
  isHoneypotFilled,
  oneLine,
  parseContact,
  type ContactField,
} from '@/domain/content/contact'
import { verifyTurnstile } from '@/data/turnstile'
import { env } from '@/env'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

export type ContactState = {
  status: 'idle' | 'success' | 'error'
  /** Fields to fix, each with its message under the field. */
  fields?: Partial<Record<ContactField, true>>
  /** A problem with the whole form: too many messages, the anti-spam check, a server fault. */
  problem?: 'rate' | 'captcha' | 'generic'
  /** What was typed, so a mistake does not erase it. */
  values?: { name: string; email: string; message: string }
}

const HOUR = 60 * 60 * 1000

/**
 * Saves a contact message, then e-mails it. The message is saved first: if the e-mail service
 * is down the message is still in the admin panel, and the visitor is told it was received,
 * which is true. A bot that fills the hidden field gets the same answer and nothing is saved.
 */
export async function sendContactMessage(
  _previous: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const raw = Object.fromEntries(formData)
  const values = {
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    message: String(raw.message ?? ''),
  }

  if (isHoneypotFilled(raw.website)) return { status: 'success' }

  const parsed = parseContact(raw)
  if (!parsed.ok) return { status: 'error', fields: parsed.errors, values }

  if (!(await verifyTurnstile(raw['cf-turnstile-response']))) {
    return { status: 'error', problem: 'captcha', values }
  }

  try {
    const payload = await getPayload({ config })
    const since = new Date(Date.now() - HOUR).toISOString()
    const [sameEmail, all] = await Promise.all([
      payload.count({
        collection: 'contact-messages',
        where: { email: { equals: parsed.data.email }, createdAt: { greater_than: since } },
      }),
      payload.count({
        collection: 'contact-messages',
        where: { createdAt: { greater_than: since } },
      }),
    ])
    if (isContactRateLimited({ sameEmail: sameEmail.totalDocs, all: all.totalDocs })) {
      return { status: 'error', problem: 'rate', values }
    }

    // The language comes with the form: next-intl's request locale is not available in an action.
    const locale = raw.locale
    const saved = await payload.create({
      collection: 'contact-messages',
      data: {
        ...parsed.data,
        language: isLocale(locale) ? locale : DEFAULT_LOCALE,
        emailStatus: env.CONTACT_INBOX_EMAIL ? 'pending' : 'notConfigured',
      },
    })

    if (env.CONTACT_INBOX_EMAIL) {
      let emailStatus: 'sent' | 'failed' = 'sent'
      try {
        await payload.sendEmail({
          to: env.CONTACT_INBOX_EMAIL,
          replyTo: parsed.data.email,
          subject: `[Contact] ${oneLine(parsed.data.name)}`,
          text: `${parsed.data.name} <${parsed.data.email}>\n\n${parsed.data.message}`,
        })
      } catch (error) {
        emailStatus = 'failed'
        // No name, address or text in the log: only that it failed, and which message.
        payload.logger.error({ err: error, messageId: saved.id }, 'contact e-mail not sent')
      }
      await payload.update({
        collection: 'contact-messages',
        id: saved.id,
        data: { emailStatus },
      })
    }
    return { status: 'success' }
  } catch (error) {
    console.error('contact message failed', error instanceof Error ? error.message : 'unknown')
    return { status: 'error', problem: 'generic', values }
  }
}
