'use server'

import config from '@payload-config'
import { getTranslations } from 'next-intl/server'
import { getPayload } from 'payload'

import { verifyTurnstile } from '@/data/turnstile'
import {
  makeToken,
  parseSubscription,
  readToken,
  subscribeAction,
} from '@/domain/content/newsletter'
import { isContactRateLimited, isHoneypotFilled } from '@/domain/content/contact'
import { env } from '@/env'
import { localizedPath } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

export type SubscribeState = {
  status: 'idle' | 'success' | 'error'
  fields?: { email?: true; consent?: true }
  problem?: 'rate' | 'generic'
  values?: { email: string }
}

export type TokenState = { status: 'idle' | 'done' | 'error' }

const HOUR = 60 * 60 * 1000

/**
 * Starts a sign-up: saves the address as `pending` with the sentence the visitor agreed to, and
 * e-mails a confirmation link. Nothing is sent to the list until that link is used. The answer
 * is the same for a new address and one already confirmed, so it cannot be used to find out who
 * is subscribed.
 */
export async function subscribeNewsletter(
  _previous: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  const raw = Object.fromEntries(formData)
  const values = { email: String(raw.email ?? '') }
  if (isHoneypotFilled(raw.website)) return { status: 'success' }

  const parsed = parseSubscription(raw)
  if (!parsed.ok) return { status: 'error', fields: parsed.errors, values }
  if (!(await verifyTurnstile(raw['cf-turnstile-response']))) {
    return { status: 'error', problem: 'generic', values }
  }

  const locale = isLocale(raw.locale) ? raw.locale : DEFAULT_LOCALE
  const now = new Date()
  try {
    const payload = await getPayload({ config })
    const recent = await payload.count({
      collection: 'newsletter-subscribers',
      where: { createdAt: { greater_than: new Date(now.getTime() - HOUR).toISOString() } },
    })
    // The same flood limit as the contact form: many new addresses in an hour is not a person.
    if (isContactRateLimited({ sameEmail: 0, all: recent.totalDocs })) {
      return { status: 'error', problem: 'rate', values }
    }

    const found = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: parsed.email } },
      limit: 1,
      depth: 0,
    })
    const existing = found.docs[0] ?? null
    const action = subscribeAction(existing, now)
    if (action === 'nothing') return { status: 'success' }
    if (action === 'wait') return { status: 'error', problem: 'rate', values }

    const t = await getTranslations({ locale, namespace: 'Newsletter' })
    const data = {
      email: parsed.email,
      status: 'pending' as const,
      language: locale,
      consentText: t('consent'),
      consentAt: now.toISOString(),
    }
    if (existing) {
      await payload.update({ collection: 'newsletter-subscribers', id: existing.id, data })
    } else {
      await payload.create({ collection: 'newsletter-subscribers', data })
    }

    const token = makeToken('confirm', parsed.email, env.PAYLOAD_SECRET, now)
    const link = `${env.NEXT_PUBLIC_SITE_URL}${localizedPath('/newsletter/confirm', locale)}?token=${token}`
    await payload.sendEmail({
      to: parsed.email,
      subject: t('mail.subject'),
      text: t('mail.text', { link }),
    })
    return { status: 'success' }
  } catch (error) {
    console.error('newsletter sign-up failed', error instanceof Error ? error.message : 'unknown')
    return { status: 'error', problem: 'generic', values }
  }
}

/** Marks the address in a valid confirmation link as confirmed. Opening the link only shows a button. */
export async function confirmNewsletter(
  _previous: TokenState,
  formData: FormData,
): Promise<TokenState> {
  const email = readToken(
    String(formData.get('token') ?? ''),
    'confirm',
    env.PAYLOAD_SECRET,
    new Date(),
  )
  if (!email) return { status: 'error' }
  try {
    const payload = await getPayload({ config })
    const found = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: email } },
      limit: 1,
      depth: 0,
    })
    const subscriber = found.docs[0]
    if (!subscriber) return { status: 'error' }
    if (subscriber.status !== 'confirmed') {
      await payload.update({
        collection: 'newsletter-subscribers',
        id: subscriber.id,
        data: { status: 'confirmed', confirmedAt: new Date().toISOString() },
      })
    }
    return { status: 'done' }
  } catch {
    return { status: 'error' }
  }
}

/** Marks the address in a valid unsubscribe link as unsubscribed. */
export async function unsubscribeNewsletter(
  _previous: TokenState,
  formData: FormData,
): Promise<TokenState> {
  const email = readToken(
    String(formData.get('token') ?? ''),
    'unsubscribe',
    env.PAYLOAD_SECRET,
    new Date(),
  )
  if (!email) return { status: 'error' }
  try {
    const payload = await getPayload({ config })
    const found = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: email } },
      limit: 1,
      depth: 0,
    })
    const subscriber = found.docs[0]
    if (subscriber && subscriber.status !== 'unsubscribed') {
      await payload.update({
        collection: 'newsletter-subscribers',
        id: subscriber.id,
        data: { status: 'unsubscribed' },
      })
    }
    return { status: 'done' }
  } catch {
    return { status: 'error' }
  }
}
