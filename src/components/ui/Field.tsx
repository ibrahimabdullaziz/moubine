import {
  cloneElement,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react'

import { cn } from './cn'
import { Icon } from './Icon'

/**
 * Form fields from docs/design/screens (Confirm, Teacher). Text is 18px, never under 16px, so
 * iOS does not zoom in. `Field` adds the label, the hint and the error around one control, and
 * links them with `aria-describedby`. An error says how to fix the value, not only that it is wrong:
 * "Ajoutez l’indicatif du pays, par exemple +33." What the visitor typed stays in the field.
 */
export function Field({
  id,
  label,
  hint,
  error,
  className,
  children,
}: {
  id: string
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  className?: string
  children: ReactElement<ComponentProps<'input'>>
}) {
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-base font-medium">
        {label}
      </label>
      {isValidElement(children)
        ? cloneElement(children, {
            id,
            'aria-describedby': describedBy,
            'aria-invalid': error ? true : undefined,
          })
        : children}
      {error && <FieldError id={errorId!}>{error}</FieldError>}
      {hint && (
        <p id={hintId} className="text-base text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-2 text-base text-danger">
      <Icon name="alert" size={20} className="mt-0.5" />
      <span>{children}</span>
    </p>
  )
}

const CONTROL = cn(
  'w-full min-w-0 border border-field bg-white text-green',
  'placeholder:text-muted hover:border-green',
  'aria-invalid:border-[1.5px] aria-invalid:border-danger',
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-field',
)

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(CONTROL, 'rounded-field px-4 py-[13px]', className)} {...props} />
}

export function Textarea({ className, rows = 3, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={rows}
      className={cn(CONTROL, 'resize-y rounded-[14px] px-4 py-3', className)}
      {...props}
    />
  )
}

/**
 * A native <select>: the phone's own picker on mobile, and the keyboard works as expected.
 * `pill` is the small rounded one next to a sentence, like the time zone on the booking screen.
 */
export function Select({
  variant = 'field',
  className,
  children,
  ...props
}: ComponentProps<'select'> & { variant?: 'field' | 'pill' }) {
  return (
    <span className={cn('relative inline-flex', variant === 'field' && 'w-full', className)}>
      <select
        className={cn(
          CONTROL,
          'cursor-pointer appearance-none',
          variant === 'field'
            ? 'rounded-field py-[13px] ps-4 pe-12'
            : 'rounded-pill py-[9px] ps-4 pe-11 font-medium',
        )}
        {...props}
      >
        {children}
      </select>
      <Icon
        name="chevron-down"
        size={20}
        className={cn(
          'pointer-events-none absolute top-1/2 -translate-y-1/2 text-gold-dark',
          variant === 'field' ? 'end-4' : 'end-3.5',
        )}
      />
    </span>
  )
}

/** A checkbox with its label on the side, 24px box and the whole line clickable. */
export function Checkbox({
  label,
  error,
  className,
  id,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { label: ReactNode; error?: ReactNode; id: string }) {
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={id}
        className="flex min-h-11 cursor-pointer items-start gap-3.5 text-[17px] has-disabled:cursor-not-allowed has-disabled:opacity-50"
      >
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className="mt-0.5 size-6 flex-none cursor-pointer accent-green disabled:cursor-not-allowed"
          {...props}
        />
        <span>{label}</span>
      </label>
      {error && <FieldError id={errorId!}>{error}</FieldError>}
    </div>
  )
}
