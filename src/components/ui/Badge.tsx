import type { ReactNode } from 'react'

import { cn } from './cn'

/**
 * A short status next to a session or an order: "Confirmé", "En attente", "Annulé".
 * Every tone keeps a contrast of at least 4.5:1. The word says the status; the colour only helps.
 */
export type BadgeTone = 'neutral' | 'warm' | 'success' | 'danger'

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-mint text-green',
  warm: 'bg-gold-pale text-gold-dark',
  success: 'bg-mint text-success',
  danger: 'border border-danger bg-white text-danger',
}

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-pill px-3 py-0.5 text-base font-medium whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
