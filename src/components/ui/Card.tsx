import type { ComponentProps, ElementType, ReactNode } from 'react'

import { cn } from './cn'

/**
 * A rounded block of content, as in the dashboards: no shadow and no border, only a background.
 * `white` for lists, `warm` (gold-pale) for the one card that matters, `mint` for calm notes,
 * `dark` for the main information of the screen (next session, order total).
 */
export type CardTone = 'white' | 'warm' | 'mint' | 'dark'

const TONES: Record<CardTone, string> = {
  white: 'bg-white text-green',
  warm: 'bg-gold-pale text-green',
  mint: 'bg-mint text-green',
  dark: 'bg-green text-paper',
}

export function Card({
  as: Tag = 'section',
  tone = 'white',
  size = 'lg',
  className,
  children,
  ...props
}: {
  as?: ElementType
  tone?: CardTone
  /** `lg`: 32px radius and padding, as on desktop. `md`: 24px, for mobile and inner blocks. */
  size?: 'lg' | 'md'
  className?: string
  children: ReactNode
} & Omit<ComponentProps<'section'>, 'className' | 'children'>) {
  return (
    <Tag
      className={cn(
        'flex flex-col gap-3',
        size === 'lg' ? 'rounded-card p-8' : 'rounded-panel p-6',
        TONES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  )
}

/** The card title, El Messiri 500 at 24px, as in the dashboard cards. */
export function CardTitle({
  as: Tag = 'h3',
  className,
  children,
}: {
  as?: ElementType
  className?: string
  children: ReactNode
}) {
  return (
    <Tag className={cn('font-display text-2xl leading-[1.3] font-medium', className)}>
      {children}
    </Tag>
  )
}

/** A thin line between rows. Decorative unless `decorative={false}`. */
export function Separator({
  tone = 'light',
  decorative = true,
  className,
}: {
  tone?: 'light' | 'dark' | 'mint'
  decorative?: boolean
  className?: string
}) {
  return (
    <hr
      aria-hidden={decorative || undefined}
      className={cn(
        'border-0 border-t',
        tone === 'light' && 'border-line',
        tone === 'dark' && 'border-line-on-dark',
        tone === 'mint' && 'border-line-on-mint',
        className,
      )}
    />
  )
}
