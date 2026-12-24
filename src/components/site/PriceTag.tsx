import type { ReactNode } from 'react'

import { cn } from '@/components/ui/cn'
import { formatPrice } from '@/i18n/format'
import type { Locale } from '@/i18n/locales'

/**
 * A price from integer cents, formatted for the page language ("45,00 €", "€45.00").
 * Until the client gives a price, pass `cents={null}` and the bracketed `placeholder`
 * ("[PRIX] €"): it stays visibly unfinished and is marked `data-placeholder` for the checks.
 */
export function PriceTag({
  cents,
  locale,
  currency = 'EUR',
  placeholder,
  size = 'md',
  suffix,
  className,
}: {
  cents: number | null
  locale: Locale
  currency?: string
  placeholder: string
  /** sm 40px (course card), md 46px (package), lg 60px (featured package). */
  size?: 'sm' | 'md' | 'lg'
  /** Small text after the price, in the body font: "la séance, en forfait". */
  suffix?: ReactNode
  className?: string
}) {
  const isPlaceholder = cents === null
  return (
    <p
      data-placeholder={isPlaceholder || undefined}
      className={cn(
        'font-display leading-[1.3] font-normal',
        size === 'sm' && 'text-[40px]',
        size === 'md' && 'text-[46px]',
        size === 'lg' && 'text-[60px]',
        className,
      )}
    >
      <bdi>{isPlaceholder ? placeholder : formatPrice(cents, locale, currency)}</bdi>
      {suffix && <span className="ms-2 font-body text-[17px]">{suffix}</span>}
    </p>
  )
}
