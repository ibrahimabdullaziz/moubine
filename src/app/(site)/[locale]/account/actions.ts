'use server'

import config from '@payload-config'
import { login, logout } from '@payloadcms/next/auth'
import { headers } from 'next/headers'
import { notFound, unstable_rethrow } from 'next/navigation'
import { getPayload } from 'payload'

import { getSessionUser } from '@/data/session'
import {
  createLimiter,
  parseRegistration,
  parseStudent,
  passwordProblem,
  type PasswordProblem,
} from '@/domain/people/account'
import { isTimeZone } from '@/domain/people/contact'
import { isHoneypotFilled } from '@/domain/content/contact'
import { redirect } from '@/i18n/navigation'
import { DEFAULT_LOCALE, isLocale, LOCALES, type Locale } from '@/i18n/locales'

import ar from '../../../../../messages/ar.json'
import en from '../../../../../messages/en.json'
import fr from '../../../../../messages/fr.json'

const HOUR = 60 * 60 * 1000

export type AuthState = {
  status: 'idle' | 'done' | 'error'
  /** Fields to fix, each with the key of its message under the field. */
  fields?: Record<string, string>
  /** A problem with the whole form: the key of its message. */
  problem?: string
  /** What was typed, so a mistake does not erase it. Never the password. */
  values?: Record<string, string>
}

const registerLimit = createLimiter(5, HOUR)
const loginLimit = createLimiter(10, 15 * 60 * 1000)
const forgotLimit = createLimiter(5, HOUR)

const localeOf = (raw: unknown): Locale => (isLocale(raw) ? raw : DEFAULT_LOCALE)

/** One address per device for the limits, from the proxy's header. */
async function clientKey(): Promise<string> {
  const forwarded = (await headers()).get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || 'local'
}

const PASSWORD_KEY: Record<PasswordProblem, string> = {
  short: 'short',
  common: 'common',
  email: 'same',
}

/**
 * Sign-up. The answer is the same whether the address is new or already registered, so the form
 * cannot be used to find out who has an account. What was agreed to, with the words shown and the
 * time, is saved on the account.
 */
export async function register(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const raw = Object.fromEntries(formData)
  const locale = localeOf(raw.locale)
  const values = {
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    whatsapp: String(raw.whatsapp ?? ''),
  }
  if (isHoneypotFilled(raw.website)) return { status: 'done' }

  const parsed = parseRegistration(raw)
  if (!parsed.ok) {
    const fields = { ...parsed.errors }
    if (fields.password) {
      const problem = passwordProblem(String(raw.password ?? ''), values.email)
      fields.password = problem ? PASSWORD_KEY[problem] : 'short'
    }
    return { status: 'error', fields, values }
  }
  if (!registerLimit.allow(await clientKey(), Date.now())) {
    return { status: 'error', problem: 'rate', values }
  }

  const { value } = parsed
  const texts = { fr: fr.Account.register, ar: ar.Account.register, en: en.Account.register }[
    locale
  ]
  const now = new Date().toISOString()
  try {
    const payload = await getPayload({ config })
    // The first account ever made owns the site, and that one is made in the admin panel.
    const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
    if (totalDocs === 0) return { status: 'error', problem: 'generic', values }

    const existing = await payload.count({
      collection: 'users',
      where: { email: { equals: value.email } },
      overrideAccess: true,
    })
    if (existing.totalDocs > 0) return { status: 'done' }

    await payload.create({
      collection: 'users',
      data: {
        name: value.name,
        email: value.email,
        password: value.password,
        whatsapp: value.whatsapp,
        preferredLanguage: locale,
        role: 'customer',
        status: 'active',
        timezone: 'Europe/Paris',
        consents: {
          whatsappConsentAt: now,
          whatsappConsentText: texts.consent,
          adultConfirmedAt: now,
          ...(value.marketing
            ? { marketingConsentAt: now, marketingConsentText: texts.marketing }
            : {}),
        },
      },
      overrideAccess: true,
    })
  } catch (error) {
    console.error('register failed', error instanceof Error ? error.name : 'unknown')
    return { status: 'error', problem: 'generic', values }
  }
  return { status: 'done' }
}

/** Log in. The message never says whether the address has an account. */
export async function logIn(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const raw = Object.fromEntries(formData)
  const locale = localeOf(raw.locale)
  const email = String(raw.email ?? '')
    .trim()
    .toLowerCase()
  const values = { email }
  const password = String(raw.password ?? '')
  if (!email || !password) return { status: 'error', problem: 'credentials', values }
  if (!loginLimit.allow(`${await clientKey()}|${email}`, Date.now())) {
    return { status: 'error', problem: 'rate', values }
  }

  try {
    await login({ collection: 'users', config, email, password })
  } catch (error) {
    const name = error instanceof Error ? error.name : ''
    if (name === 'LockedAuth') return { status: 'error', problem: 'locked', values }
    if (name === 'UnverifiedEmail') return { status: 'error', problem: 'unverified', values }
    if (name === 'AuthenticationError') return { status: 'error', problem: 'credentials', values }
    if (error instanceof Error && 'status' in error && error.status === 403) {
      return { status: 'error', problem: 'suspended', values }
    }
    console.error('login failed', error instanceof Error ? error.name : 'unknown')
    return { status: 'error', problem: 'generic', values }
  }
  redirect({ href: '/account', locale })
  return { status: 'idle' }
}

export async function logOut(formData: FormData): Promise<void> {
  const locale = localeOf(formData.get('locale'))
  await logout({ config, allSessions: formData.get('all') === 'on' })
  redirect({ href: '/account/login', locale })
}

/** Sends the reset link when an account exists; the answer is the same either way. */
export async function forgotPassword(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { status: 'error', fields: { email: 'email' }, values: { email } }
  }
  if (!forgotLimit.allow(`${await clientKey()}|${email}`, Date.now())) {
    return { status: 'error', problem: 'rate', values: { email } }
  }
  try {
    const payload = await getPayload({ config })
    await payload.forgotPassword({ collection: 'users', data: { email } })
  } catch (error) {
    // An unknown address is not an error for the visitor.
    console.error('forgot password failed', error instanceof Error ? error.name : 'unknown')
  }
  return { status: 'done' }
}

export async function resetPassword(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const token = String(formData.get('token') ?? '')
  const password = String(formData.get('password') ?? '')
  const problem = passwordProblem(password)
  if (problem) return { status: 'error', fields: { password: PASSWORD_KEY[problem] } }
  try {
    const payload = await getPayload({ config })
    await payload.resetPassword({
      collection: 'users',
      data: { token, password },
      overrideAccess: true,
    })
  } catch (error) {
    const name = error instanceof Error ? error.name : ''
    // A wrong or used token: Payload answers with a "forbidden" error.
    if (name === 'Forbidden' || name === 'APIError') return { status: 'error', problem: 'bad' }
    console.error('reset password failed', error instanceof Error ? error.name : 'unknown')
    return { status: 'error', problem: 'generic' }
  }
  return { status: 'done' }
}

/** Confirms the address from the link in the sign-up e-mail, when the button is pressed. */
export async function verifyEmail(_previous: AuthState, formData: FormData): Promise<AuthState> {
  try {
    const payload = await getPayload({ config })
    await payload.verifyEmail({ collection: 'users', token: String(formData.get('token') ?? '') })
  } catch {
    return { status: 'error', problem: 'bad' }
  }
  return { status: 'done' }
}

export type StudentState = {
  status: 'idle' | 'error'
  fields?: Record<string, string>
  problem?: string
  values?: Record<string, string>
}

/**
 * Adds or changes a student profile of the signed-in account. A profile of another account is a
 * 404, the same as one that does not exist. A child keeps a call name and a birth year only.
 */
export async function saveStudent(
  _previous: StudentState,
  formData: FormData,
): Promise<StudentState> {
  const user = await getSessionUser()
  const raw = Object.fromEntries(formData)
  const locale = localeOf(raw.locale)
  if (!user) redirect({ href: '/account/login', locale })
  const values = Object.fromEntries(
    ['displayName', 'who', 'birthYear', 'level', 'teacherGenderPreference'].map((key) => [
      key,
      String(raw[key] ?? ''),
    ]),
  )
  const parsed = parseStudent(raw, new Date().getUTCFullYear())
  if (!parsed.ok) return { status: 'error', fields: parsed.errors, values }

  const payload = await getPayload({ config })
  const id = typeof raw.id === 'string' && raw.id ? raw.id : null
  const data = {
    displayName: parsed.value.displayName,
    isChild: parsed.value.isChild,
    birthYear: parsed.value.birthYear,
    level: parsed.value.level as 'beginner' | 'intermediate' | 'advanced' | null,
    teacherGenderPreference: parsed.value.teacherGenderPreference,
  }
  try {
    if (id) {
      const found = await payload.find({
        collection: 'students',
        where: { id: { equals: id }, account: { equals: user!.id } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (!found.docs[0]) notFound()
      await payload.update({
        collection: 'students',
        id,
        data: {
          ...data,
          ...(data.isChild && !found.docs[0].isChild
            ? { guardianConfirmedAt: new Date().toISOString() }
            : {}),
        },
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'students',
        data: {
          ...data,
          account: user!.id,
          ...(data.isChild ? { guardianConfirmedAt: new Date().toISOString() } : {}),
        },
        overrideAccess: true,
      })
    }
  } catch (error) {
    unstable_rethrow(error)
    console.error('save student failed', error instanceof Error ? error.name : 'unknown')
    return { status: 'error', problem: 'generic', values }
  }
  redirect({ href: '/account', locale })
  return { status: 'idle' }
}

/** Archives a profile, or brings it back. Only the account's own profiles. */
export async function archiveStudent(formData: FormData): Promise<void> {
  const user = await getSessionUser()
  const locale = localeOf(formData.get('locale'))
  if (!user) redirect({ href: '/account/login', locale })
  const id = String(formData.get('id') ?? '')
  const payload = await getPayload({ config })
  const found = await payload.find({
    collection: 'students',
    where: { id: { equals: id }, account: { equals: user!.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (!found.docs[0]) notFound()
  await payload.update({
    collection: 'students',
    id,
    data: { archived: formData.get('restore') !== 'on' },
    overrideAccess: true,
  })
  redirect({ href: '/account', locale })
}

export type SettingsState = { status: 'idle' | 'saved' | 'error'; problem?: string }

/** The language of the e-mails and the time zone of the times shown. */
export async function saveSettings(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const user = await getSessionUser()
  const locale = localeOf(formData.get('locale'))
  if (!user) redirect({ href: '/account/login', locale })
  const language = formData.get('preferredLanguage')
  const timezone = String(formData.get('timezone') ?? '')
  if (!isTimeZone(timezone)) return { status: 'error', problem: 'timezone' }
  if (!LOCALES.some((code) => code === language)) return { status: 'error', problem: 'generic' }
  try {
    const payload = await getPayload({ config })
    await payload.update({
      collection: 'users',
      id: user!.id,
      data: { preferredLanguage: language as Locale, timezone },
      overrideAccess: true,
    })
  } catch (error) {
    console.error('save settings failed', error instanceof Error ? error.name : 'unknown')
    return { status: 'error', problem: 'generic' }
  }
  return { status: 'saved' }
}
