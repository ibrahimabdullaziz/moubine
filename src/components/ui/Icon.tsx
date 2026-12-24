import { cn } from './cn'

/**
 * The line icons drawn in docs/design/screens, on a 24px grid. Decorative: the text next to an
 * icon, or the button's `aria-label`, carries the meaning. They take the current text colour;
 * use `text-gold-dark` on light backgrounds and `text-gold` on dark ones, as in the designs.
 * `chevron-start` and `chevron-end` turn around in right-to-left pages.
 */
const PATHS = {
  chat: (
    <>
      <path d="M4.5 5.5H19.5V16.5H11L6.5 20.5V16.5H4.5Z" />
      <path d="M8.5 11H8.6M12 11H12.1M15.5 11H15.6" />
    </>
  ),
  phone: (
    <path d="M6.5 4H9.7L11.2 8.2L9.2 9.7C10.2 12 12 13.8 14.3 14.8L15.8 12.8L20 14.3V17.5C20 18.9 18.9 20 17.5 20C10.3 19.6 4.4 13.7 4 6.5C4 5.1 5.1 4 6.5 4Z" />
  ),
  menu: <path d="M4 8H20M4 16H20" />,
  close: <path d="M6 6 18 18M18 6 6 18" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12H20.5M12 3.5C8 8 8 16 12 20.5C16 16 16 8 12 3.5" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20C5 15.5 8 14.2 12 14.2S19 15.5 19.5 20" />
    </>
  ),
  book: (
    <path d="M12 7C10 5.5 7 5 4 5.5V18C7 17.5 10 18 12 19.5C14 18 17 17.5 20 18V5.5C17 5 14 5.5 12 7ZM12 7V19.5" />
  ),
  check: <path d="M5 12.5 10 17.5 19 7" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12L15 14" />
    </>
  ),
  'chevron-start': <path d="M15 5 8 12 15 19" />,
  'chevron-end': <path d="M9 5 16 12 9 19" />,
  'chevron-down': <path d="M5 9 12 16 19 9" />,
  copy: <path d="M9 9H19V20H9ZM15 9V4H5V15H9" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V13M12 16.4V16.5" />
    </>
  ),
} as const

export type IconName = keyof typeof PATHS

const MIRRORED: ReadonlySet<IconName> = new Set(['chevron-start', 'chevron-end'])

export function Icon({
  name,
  size = 22,
  strokeWidth = 1.8,
  mirror = MIRRORED.has(name),
  className,
}: {
  name: IconName
  size?: number
  strokeWidth?: number
  /**
   * Flip in right-to-left pages. On by default for direction icons; turn it off inside a box that
   * is left to right in every language (the letters ring), where left always means left.
   */
  mirror?: boolean
  className?: string
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('block flex-none', mirror && 'rtl:-scale-x-100', className)}
    >
      {PATHS[name]}
    </svg>
  )
}
