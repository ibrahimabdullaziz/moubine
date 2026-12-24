import { LOGO_PATHS as P } from './logoPaths'

/**
 * The three brand shapes, taken from the logo. Decorative: hidden from screen readers, and drawn
 * in the current text colour (`text-green`, `text-gold-dark`...).
 * For a large arch behind content (cards, the teacher photo), use a box with `rounded-t-full`:
 * the same half circle on top and straight sides, at any width.
 */
type ShapeProps = { className?: string }

export function ArchShape({ className = '' }: ShapeProps) {
  return (
    <svg viewBox="0 0 104 132" aria-hidden className={`block ${className}`}>
      <path d="M0 132V52A52 52 0 0 1 104 52V132Z" fill="currentColor" />
    </svg>
  )
}

export function BookShape({ className = '' }: ShapeProps) {
  return (
    <svg viewBox="0 0 76 44.5" aria-hidden className={`block ${className}`}>
      <path transform="translate(-14 -71.5)" d={P.book} fill="currentColor" />
    </svg>
  )
}

export function DammaShape({ className = '' }: ShapeProps) {
  return (
    <svg viewBox="1035 -1162 272 339" aria-hidden className={`block ${className}`}>
      <path d={P.damma} fill="currentColor" />
    </svg>
  )
}
