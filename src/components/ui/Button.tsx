import type { ComponentProps, ReactNode } from 'react'

import { Link } from '@/i18n/navigation'

import { cn } from './cn'

/**
 * Buttons from docs/design/screens/Identity.html. One `primary` per screen: green on light
 * backgrounds, gold on dark ones (`tone="dark"`). `secondary` is the outlined button, used for
 * WhatsApp. `text` looks like a link. `danger` is for an action that cannot be undone.
 * `Button` is a <button>; `ButtonLink` goes to another page of the site with the same look.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger'
export type ButtonTone = 'light' | 'dark'
export type ButtonSize = 'md' | 'sm'

type StyleProps = {
  variant?: ButtonVariant
  tone?: ButtonTone
  size?: ButtonSize
  /** Stretch to the width of the parent, as on mobile forms. */
  block?: boolean
}

const VARIANTS: Record<ButtonVariant, Record<ButtonTone, string>> = {
  primary: {
    light: 'bg-green text-paper hover:bg-green-light [&_svg]:text-gold',
    dark: 'bg-gold text-green-deep hover:bg-gold-hover',
  },
  secondary: {
    light: 'border-[1.5px] border-green text-green hover:bg-mint [&_svg]:text-gold-dark',
    dark: 'border-[1.5px] border-outline-on-dark text-paper hover:bg-green-light [&_svg]:text-gold',
  },
  text: {
    light: 'text-green underline underline-offset-[6px] hover:decoration-2',
    dark: 'text-paper underline underline-offset-[6px] hover:decoration-2',
  },
  danger: {
    light: 'bg-danger text-white hover:bg-danger/90',
    dark: 'bg-danger text-white hover:bg-danger/90',
  },
}

// The outlined button loses 1.5px of padding to its border, so both end up the same height.
const SIZES: Record<ButtonSize, Record<'filled' | 'outlined' | 'text', string>> = {
  md: { filled: 'px-8 py-[17px]', outlined: 'px-7 py-[15.5px]', text: 'py-2.5' },
  sm: { filled: 'px-6 py-[13px]', outlined: 'px-[22.5px] py-[11.5px]', text: 'py-2' },
}

export function buttonClasses({
  variant = 'primary',
  tone = 'light',
  size = 'md',
  block = false,
}: StyleProps = {}): string {
  const shape = variant === 'text' ? 'text' : variant === 'secondary' ? 'outlined' : 'filled'
  return cn(
    'relative inline-flex min-h-11 items-center justify-center gap-3 text-center leading-[1.4] font-medium',
    'cursor-pointer transition-transform duration-(--dur-1) ease-soft active:scale-[0.98]',
    // Loading also disables the button, but must not look disabled: it is working.
    '[&:disabled:not([aria-busy])]:cursor-not-allowed [&:disabled:not([aria-busy])]:opacity-50',
    'disabled:active:scale-100 aria-busy:cursor-wait',
    'aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    // The focus ring takes the text colour by default, invisible on a filled button: set it apart.
    tone === 'light'
      ? variant === 'danger'
        ? 'focus-visible:outline-danger'
        : 'focus-visible:outline-green'
      : 'focus-visible:outline-paper',
    shape !== 'text' && 'rounded-pill',
    VARIANTS[variant][tone],
    SIZES[size][shape],
    block && 'w-full',
  )
}

type ButtonProps = ComponentProps<'button'> &
  StyleProps & {
    /** Shows a spinner in place of the label, keeps the width, and blocks a second click. */
    loading?: boolean
    icon?: ReactNode
  }

export function Button({
  variant,
  tone,
  size,
  block,
  loading = false,
  icon,
  type = 'button',
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClasses({ variant, tone, size, block }), className)}
      {...props}
    >
      {/* opacity, not visibility: the label stays the button's accessible name while loading. */}
      <span className={cn('inline-flex items-center gap-3', loading && 'opacity-0')}>
        {icon}
        {children}
      </span>
      {loading && (
        <span aria-hidden className="absolute inset-0 flex items-center justify-center">
          <Spinner />
        </span>
      )}
    </button>
  )
}

type ButtonLinkProps = ComponentProps<typeof Link> & StyleProps & { icon?: ReactNode }

export function ButtonLink({
  variant,
  tone,
  size,
  block,
  icon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClasses({ variant, tone, size, block }), className)} {...props}>
      {icon}
      {children}
    </Link>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      className={cn('animate-spin', className)}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
