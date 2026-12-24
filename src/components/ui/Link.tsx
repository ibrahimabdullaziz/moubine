import type { ComponentProps } from 'react'

import { Link as IntlLink } from '@/i18n/navigation'

import { cn } from './cn'

/**
 * The site's text link, on top of next-intl's `Link` (keeps the current language). It takes the
 * text colour, so the same link works on light and dark backgrounds.
 * `standalone` is a link on its own line ("Voir les cours de Coran"), with a 44px touch area.
 * `inline` sits inside a sentence and leaves the line height alone.
 */
export function Link({
  variant = 'standalone',
  className,
  ...props
}: ComponentProps<typeof IntlLink> & { variant?: 'standalone' | 'inline' }) {
  return <IntlLink className={cn(linkClasses(variant), className)} {...props} />
}

export function linkClasses(variant: 'standalone' | 'inline' = 'standalone'): string {
  return cn(
    'underline decoration-1 underline-offset-[6px] hover:decoration-2',
    variant === 'standalone' && 'inline-flex min-h-11 items-center py-2.5 font-medium',
  )
}
