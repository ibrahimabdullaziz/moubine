import { isE164, normalizePhone } from './contact'

export const MIN_PASSWORD_LENGTH = 10

/**
 * The most used passwords that are long enough to pass the length rule. Not a full list: it
 * stops the obvious ones, the length rule and Payload's lock-out do the rest.
 */
const COMMON_PASSWORDS = new Set([
  '1234567890',
  '0123456789',
  '12345678910',
  '123456789012',
  'azertyuiop',
  'azertyuiop123',
  'qwertyuiop',
  'qwertyuiop123',
  'password12',
  'password123',
  'password1234',
  'motdepasse',
  'motdepasse1',
  'motdepasse123',
  'iloveyou123',
  'abcdefghij',
  'abcd1234567',
  'changeme123',
  'bienvenue123',
  'welcome1234',
  'letmein1234',
  'admin12345',
  'administrator',
  '0000000000',
  '1111111111',
  'aaaaaaaaaa',
  '1q2w3e4r5t',
  '1qaz2wsx3edc',
])

export type PasswordProblem = 'short' | 'common' | 'email'

/** Why a password is refused, or null when it is fine. */
export function passwordProblem(password: string, email?: string): PasswordProblem | null {
  if (password.length < MIN_PASSWORD_LENGTH) return 'short'
  const lower = password.toLowerCase()
  if (COMMON_PASSWORDS.has(lower) || new Set(lower).size <= 2) return 'common'
  if (email && lower === email.trim().toLowerCase()) return 'email'
  return null
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export type RegistrationErrors = Partial<
  Record<'name' | 'email' | 'password' | 'whatsapp' | 'adult' | 'consent', string>
>

export type Registration = {
  name: string
  email: string
  password: string
  whatsapp: string
  marketing: boolean
}

/**
 * The sign-up form: name, e-mail, password, a WhatsApp number in international form, the
 * statement that the person is an adult, and the agreement to be contacted on WhatsApp about
 * the lessons. Marketing is a separate, optional box.
 */
export function parseRegistration(
  raw: Record<string, unknown>,
): { ok: true; value: Registration } | { ok: false; errors: RegistrationErrors } {
  const text = (key: string) => (typeof raw[key] === 'string' ? (raw[key] as string) : '')
  const name = text('name').trim()
  const email = text('email').trim().toLowerCase()
  const password = text('password')
  const whatsapp = normalizePhone(text('whatsapp'))
  const errors: RegistrationErrors = {}

  if (!name || name.length > 120) errors.name = 'name'
  if (!EMAIL.test(email) || email.length > 254) errors.email = 'email'
  const problem = passwordProblem(password, email)
  if (problem) errors.password = problem
  if (!isE164(whatsapp)) errors.whatsapp = 'whatsapp'
  if (raw.adult !== 'on') errors.adult = 'adult'
  if (raw.consent !== 'on') errors.consent = 'consent'

  if (Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, value: { name, email, password, whatsapp, marketing: raw.marketing === 'on' } }
}

export type StudentInput = {
  displayName: string
  isChild: boolean
  birthYear: number | null
  level: string | null
  teacherGenderPreference: 'none' | 'male' | 'female'
}

export type StudentErrors = Partial<Record<'displayName' | 'birthYear' | 'guardian', string>>

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const

/**
 * A student profile. A child keeps only a call name and a birth year; the person signing up
 * confirms they are an adult and responsible for the child. `thisYear` is passed in, never read.
 */
export function parseStudent(
  raw: Record<string, unknown>,
  thisYear: number,
): { ok: true; value: StudentInput } | { ok: false; errors: StudentErrors } {
  const text = (key: string) => (typeof raw[key] === 'string' ? (raw[key] as string) : '')
  const displayName = text('displayName').trim()
  const isChild = text('who') === 'child'
  const birth = Number.parseInt(text('birthYear'), 10)
  const errors: StudentErrors = {}

  if (!displayName || displayName.length > 60) errors.displayName = 'displayName'
  if (isChild) {
    if (!Number.isInteger(birth) || birth < thisYear - 18 || birth > thisYear) {
      errors.birthYear = 'birthYear'
    }
    if (raw.guardian !== 'on') errors.guardian = 'guardian'
  }
  if (Object.keys(errors).length) return { ok: false, errors }

  const level = text('level')
  const preference = text('teacherGenderPreference')
  return {
    ok: true,
    value: {
      displayName,
      isChild,
      birthYear: isChild ? birth : null,
      level: (LEVELS as readonly string[]).includes(level) ? level : null,
      teacherGenderPreference:
        preference === 'male' || preference === 'female' ? preference : 'none',
    },
  }
}

/**
 * A small in-memory limit per key (an address and an action): `max` tries in `windowMs`. It
 * lives in one server process, which is the launch setup (plan 34); a second server would need a
 * shared store.
 */
export function createLimiter(max: number, windowMs: number) {
  const tries = new Map<string, number[]>()
  return {
    /** Counts this try and says whether it is allowed. */
    allow(key: string, now: number): boolean {
      const recent = (tries.get(key) ?? []).filter((time) => now - time < windowMs)
      if (recent.length >= max) {
        tries.set(key, recent)
        return false
      }
      recent.push(now)
      tries.set(key, recent)
      if (tries.size > 5000) {
        for (const [k, v] of tries) if (v.every((time) => now - time >= windowMs)) tries.delete(k)
      }
      return true
    },
  }
}
