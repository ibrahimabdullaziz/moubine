'use client'

import { useEffect, useId, useRef } from 'react'

import { Icon } from '@/components/ui/Icon'
import { Select } from '@/components/ui/Field'
import { isTimeZone } from '@/domain/people/contact'

export type TimeZoneOption = { id: string; label: string }

/**
 * "Heures affichées pour [Paris]": the zone every time on the screen is shown in. On first load
 * it takes the browser's zone, unless the visitor already chose one (`chosen`). A zone missing
 * from the list (Tokyo, Chicago…) is added with its city name, so nobody is stuck with Paris.
 */
export function TimezoneSelect({
  value,
  onChange,
  options,
  label,
  chosen = false,
  name,
}: {
  value: string
  onChange: (timeZone: string) => void
  /** The usual zones, with city names in the page language. */
  options: TimeZoneOption[]
  /** "Heures affichées pour". */
  label: string
  /** True when `value` is the visitor's own choice: the browser zone does not replace it. */
  chosen?: boolean
  /** Form field name, when the zone is sent with a form. */
  name?: string
}) {
  const id = useId()
  const guessed = useRef(false)

  useEffect(() => {
    if (chosen || guessed.current) return
    guessed.current = true
    const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (browserZone && browserZone !== value && isTimeZone(browserZone)) onChange(browserZone)
  }, [chosen, value, onChange])

  const all = options.some((option) => option.id === value)
    ? options
    : [...options, { id: value, label: cityOf(value) }]

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-muted">
      <Icon name="globe" className="text-gold-dark" />
      <label htmlFor={id}>{label}</label>
      <Select
        id={id}
        name={name}
        variant="pill"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {all.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </Select>
    </div>
  )
}

/** "America/Los_Angeles" → "Los Angeles". */
export function cityOf(timeZone: string): string {
  return (timeZone.split('/').pop() ?? timeZone).replace(/_/g, ' ')
}
