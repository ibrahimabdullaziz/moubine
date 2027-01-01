'use client'

import { useActionState, useState } from 'react'

import { saveStudent, type StudentState } from '@/app/(site)/[locale]/account/actions'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, FieldError, Input, Select } from '@/components/ui/Field'
import { RadioCards } from '@/components/ui/RadioCards'

export type StudentTexts = {
  save: string
  who: string
  whoSelf: string
  whoChild: string
  displayName: string
  birthYear: string
  level: string
  levelNone: string
  levels: Record<string, string>
  teacher: string
  teacherNone: string
  teacherMale: string
  teacherFemale: string
  guardian: string
  childHint: string
  errors: Record<string, string>
}

export type StudentValues = {
  id?: string
  displayName?: string
  isChild?: boolean
  birthYear?: number | null
  level?: string | null
  teacherGenderPreference?: string | null
}

/**
 * One student profile: yours ("Moi-même") or a child's. A child asks for a call name and a birth
 * year only, and the adult confirms they are responsible. Used to add and to edit; what was typed
 * stays when something needs fixing.
 */
export function StudentForm({
  texts,
  locale,
  initial,
  idPrefix,
}: {
  texts: StudentTexts
  locale: string
  initial?: StudentValues
  idPrefix: string
}) {
  const [state, action, pending] = useActionState(saveStudent, { status: 'idle' } as StudentState)
  const v = state.values
  const [who, setWho] = useState(v?.who ?? (initial?.isChild ? 'child' : 'self'))
  const fields = state.fields ?? {}
  const error = (name: string) => (fields[name] ? texts.errors[name] : undefined)

  return (
    <form action={action} noValidate className="flex max-w-[34rem] flex-col gap-5">
      {state.problem && (
        <div role="alert">
          <FieldError id={`${idPrefix}-problem`}>{texts.errors[state.problem]}</FieldError>
        </div>
      )}
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="locale" value={locale} />
      <RadioCards
        name="who"
        legend={texts.who}
        value={who}
        onChange={setWho}
        options={[
          { value: 'self', label: texts.whoSelf },
          { value: 'child', label: texts.whoChild },
        ]}
      />
      <Field id={`${idPrefix}-name`} label={texts.displayName} error={error('displayName')}>
        <Input
          name="displayName"
          required
          maxLength={60}
          autoComplete="off"
          defaultValue={v?.displayName ?? initial?.displayName}
        />
      </Field>
      {who === 'child' && (
        <>
          <Field
            id={`${idPrefix}-birth`}
            label={texts.birthYear}
            hint={texts.childHint}
            error={error('birthYear')}
          >
            <Input
              name="birthYear"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              autoComplete="off"
              defaultValue={v?.birthYear ?? initial?.birthYear ?? ''}
            />
          </Field>
          <Checkbox
            id={`${idPrefix}-guardian`}
            name="guardian"
            label={texts.guardian}
            error={error('guardian')}
            defaultChecked={Boolean(initial?.isChild)}
          />
        </>
      )}
      <Field id={`${idPrefix}-level`} label={texts.level}>
        <Select name="level" defaultValue={v?.level ?? initial?.level ?? ''}>
          <option value="">{texts.levelNone}</option>
          {Object.entries(texts.levels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id={`${idPrefix}-teacher`} label={texts.teacher}>
        <Select
          name="teacherGenderPreference"
          defaultValue={v?.teacherGenderPreference ?? initial?.teacherGenderPreference ?? 'none'}
        >
          <option value="none">{texts.teacherNone}</option>
          <option value="male">{texts.teacherMale}</option>
          <option value="female">{texts.teacherFemale}</option>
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
