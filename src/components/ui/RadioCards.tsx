import type { ReactNode } from 'react'

import { cn } from './cn'
import { FieldError } from './Field'

export type RadioCardOption = {
  value: string
  label: ReactNode
  /** A second line turns the pill into a card, for choices that need a word of explanation. */
  description?: ReactNode
  disabled?: boolean
}

/**
 * One choice among a few, as large buttons: "Moi / Mon enfant" on the booking form, "حضر / غاب"
 * for the teacher. Real radio inputs underneath, so it works without JavaScript, inside a <form>,
 * and with the arrow keys. Works controlled (`value` + `onChange`) or not (`defaultValue`).
 */
export function RadioCards({
  name,
  legend,
  options,
  value,
  defaultValue,
  onChange,
  error,
  tone = 'light',
  className,
}: {
  name: string
  legend: ReactNode
  options: RadioCardOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  error?: ReactNode
  tone?: 'light' | 'dark'
  className?: string
}) {
  const errorId = error ? `${name}-error` : undefined
  const cards = options.some((option) => option.description)

  return (
    <fieldset
      aria-describedby={errorId}
      aria-invalid={error ? true : undefined}
      className={cn('flex min-w-0 flex-col gap-2.5', className)}
    >
      <legend className="mb-2.5 text-base font-medium">{legend}</legend>
      <div className={cn('flex gap-2.5', cards && 'flex-col sm:flex-row')}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'relative flex flex-1 cursor-pointer border-[1.5px] font-medium',
              'transition-transform duration-(--dur-1) ease-soft active:scale-[0.98]',
              'has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-current',
              'has-disabled:cursor-not-allowed has-disabled:opacity-50 has-disabled:active:scale-100',
              cards
                ? 'flex-col gap-1 rounded-panel px-5 py-4 text-start'
                : 'min-h-[52px] items-center justify-center rounded-pill px-4 text-center',
              error
                ? 'border-danger'
                : tone === 'light'
                  ? 'border-green'
                  : 'border-outline-on-dark has-checked:border-gold',
              tone === 'light'
                ? 'text-green hover:bg-mint has-checked:bg-green has-checked:text-paper'
                : 'text-paper hover:bg-green-light has-checked:bg-gold has-checked:text-green-deep',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              disabled={option.disabled}
              {...(value === undefined
                ? { defaultChecked: defaultValue === option.value }
                : { checked: value === option.value, onChange: () => onChange?.(option.value) })}
              className="sr-only"
            />
            <span>{option.label}</span>
            {option.description && (
              <span className="text-base font-normal opacity-85">{option.description}</span>
            )}
          </label>
        ))}
      </div>
      {error && <FieldError id={errorId!}>{error}</FieldError>}
    </fieldset>
  )
}
