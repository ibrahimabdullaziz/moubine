'use client'

import { useActionState } from 'react'

import { saveSettings, type SettingsState } from '@/app/(site)/[locale]/account/actions'
import { Button } from '@/components/ui/Button'
import { Field, FieldError, Select } from '@/components/ui/Field'
import { Icon } from '@/components/ui/Icon'

export type SettingsTexts = {
  language: string
  timezone: string
  save: string
  saved: string
  languages: Record<string, string>
  errors: Record<string, string>
}

/** The language of the e-mails and the time zone the times are shown in. */
export function SettingsForm({
  texts,
  locale,
  language,
  timezone,
  zones,
}: {
  texts: SettingsTexts
  locale: string
  language: string
  timezone: string
  zones: { id: string; label: string }[]
}) {
  const [state, action, pending] = useActionState(saveSettings, { status: 'idle' } as SettingsState)
  // A zone chosen before and missing from the usual list stays selectable.
  const options = zones.some((zone) => zone.id === timezone)
    ? zones
    : [{ id: timezone, label: timezone }, ...zones]

  return (
    <form action={action} className="flex max-w-[34rem] flex-col gap-5">
      {state.status === 'error' && state.problem && (
        <div role="alert">
          <FieldError id="settings-problem">{texts.errors[state.problem]}</FieldError>
        </div>
      )}
      {state.status === 'saved' && (
        <p role="status" className="flex items-center gap-3">
          <Icon name="check" size={22} className="text-success" />
          {texts.saved}
        </p>
      )}
      <input type="hidden" name="locale" value={locale} />
      <Field id="settings-language" label={texts.language}>
        <Select name="preferredLanguage" defaultValue={language}>
          {Object.entries(texts.languages).map(([value, label]) => (
            <option key={value} value={value} lang={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="settings-timezone" label={texts.timezone}>
        <Select name="timezone" defaultValue={timezone}>
          {options.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {zone.label}
            </option>
          ))}
        </Select>
      </Field>
      <div>
        <Button type="submit" loading={pending}>
          {texts.save}
        </Button>
      </div>
    </form>
  )
}
