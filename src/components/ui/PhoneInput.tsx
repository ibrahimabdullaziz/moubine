'use client'

import { useMemo, useState, type ReactNode } from 'react'

import { normalizePhone } from '@/domain/people/contact'
import {
  dialCode,
  PHONE_COUNTRIES as COUNTRIES,
  splitE164,
  toE164,
  type PhoneCountry as CountryCode,
} from '@/domain/people/phone'

import { cn } from './cn'
import { Field } from './Field'
import { Icon } from './Icon'

/**
 * A WhatsApp number: the country code on the side, the number in the field, and a hidden input
 * named `name` that holds the full number in E.164 (`+33612345678`), the only format stored.
 * Rules in src/domain/people/phone.ts. The server checks the number again; this only helps the
 * visitor get it right.
 */

export function PhoneInput({
  id,
  name,
  label,
  countryLabel,
  hint,
  error,
  locale,
  defaultValue,
  defaultCountry = 'FR',
  required,
  disabled,
  onChange,
}: {
  id: string
  name: string
  label: ReactNode
  /** Screen reader name of the country picker, e.g. "Indicatif du pays". */
  countryLabel: string
  hint?: ReactNode
  error?: ReactNode
  /** Language of the country names. */
  locale: string
  defaultValue?: string
  defaultCountry?: CountryCode
  required?: boolean
  disabled?: boolean
  onChange?: (e164: string | null) => void
}) {
  const initial = splitE164(defaultValue)
  const [country, setCountry] = useState<CountryCode>(initial?.country ?? defaultCountry)
  const [typed, setTyped] = useState(initial?.national ?? '')

  const names = useMemo(() => new Intl.DisplayNames([locale], { type: 'region' }), [locale])
  const sorted = useMemo(
    () =>
      [...COUNTRIES].sort((a, b) =>
        (names.of(a[0]) ?? a[0]).localeCompare(names.of(b[0]) ?? b[0], locale),
      ),
    [names, locale],
  )
  const dial = dialCode(country)
  const e164 = toE164(country, typed)
  const typesOwnCode = normalizePhone(typed).startsWith('+')

  function update(nextCountry: CountryCode, nextTyped: string) {
    setCountry(nextCountry)
    setTyped(nextTyped)
    onChange?.(toE164(nextCountry, nextTyped))
  }

  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <PhoneControls
        country={country}
        countryLabel={countryLabel}
        dial={dial}
        dimCode={typesOwnCode}
        countries={sorted.map(([code, countryDial]) => ({
          code,
          label: `${names.of(code) ?? code} (+${countryDial})`,
        }))}
        typed={typed}
        disabled={disabled}
        required={required}
        onCountry={(next) => update(next, typed)}
        onTyped={(next) => update(country, next)}
      >
        <input type="hidden" name={name} value={e164 ?? ''} />
      </PhoneControls>
    </Field>
  )
}

/**
 * The visible row. `Field` passes `id`, `aria-describedby` and `aria-invalid` here; they go to the
 * number input, which is what the label names.
 */
function PhoneControls({
  country,
  countryLabel,
  dial,
  dimCode,
  countries,
  typed,
  disabled,
  required,
  onCountry,
  onTyped,
  children,
  ...aria
}: {
  country: CountryCode
  countryLabel: string
  dial: string | undefined
  dimCode: boolean
  countries: { code: CountryCode; label: string }[]
  typed: string
  disabled?: boolean
  required?: boolean
  onCountry: (country: CountryCode) => void
  onTyped: (typed: string) => void
  children: ReactNode
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}) {
  const invalid = aria['aria-invalid']
  return (
    <div dir="ltr" className="flex gap-2">
      {/* The select is invisible on top of the short "+33": the full country list opens on tap. */}
      <span
        className={cn(
          'relative flex flex-none items-center gap-1.5 rounded-field border border-field bg-white ps-4 pe-3 hover:border-green',
          'has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-current',
          disabled && 'opacity-50',
          dimCode && 'text-muted',
        )}
      >
        <bdi>+{dial}</bdi>
        <Icon name="chevron-down" size={18} className="text-gold-dark" />
        <select
          aria-label={countryLabel}
          value={country}
          disabled={disabled}
          onChange={(event) => onCountry(event.target.value as CountryCode)}
          className="absolute inset-0 cursor-pointer appearance-none opacity-0"
        >
          {countries.map(({ code, label }) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </span>
      <input
        {...aria}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={typed}
        required={required}
        disabled={disabled}
        onChange={(event) => onTyped(event.target.value)}
        className={cn(
          'w-full min-w-0 rounded-field border border-field bg-white px-4 py-[13px] text-green hover:border-green',
          'disabled:cursor-not-allowed disabled:opacity-50',
          invalid && 'border-[1.5px] border-danger',
        )}
      />
      {children}
    </div>
  )
}
