import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { cn } from '@/components/ui/cn'

/**
 * What is left of the package (Student screen): "5 séances restantes sur 8" and one segment per
 * session. The balance is kept in minutes (the ledger); it is shown in sessions of the package's
 * length, as the student thinks of it. Minutes that do not make a whole session are written
 * after it ("et 30 minutes"), never rounded away. The segments are decoration: the sentence
 * carries the number.
 */
export function BalanceMeter({
  remainingMinutes,
  totalMinutes,
  sessionMinutes,
  validUntil,
  action,
  className,
}: {
  remainingMinutes: number
  totalMinutes: number
  sessionMinutes: number
  /** Already formatted, e.g. "Valable jusqu’au 30 mars". */
  validUntil?: ReactNode
  action?: ReactNode
  className?: string
}) {
  const t = useTranslations('BalanceMeter')
  const remaining = Math.max(0, remainingMinutes)
  const sessions = Math.floor(remaining / sessionMinutes)
  const extraMinutes = remaining % sessionMinutes
  const total = Math.max(1, Math.round(totalMinutes / sessionMinutes))

  return (
    <section
      className={cn('flex flex-col items-start gap-3 rounded-card bg-gold-pale p-8', className)}
    >
      <h3 className="font-display text-2xl leading-[1.3] font-medium">{t('title')}</h3>
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-display text-[72px] leading-[1.1]">{sessions}</span>
        <span>
          {t('remaining', { count: sessions, total })}
          {extraMinutes > 0 && ` ${t('extraMinutes', { minutes: extraMinutes })}`}
        </span>
      </p>
      <div aria-hidden className="flex w-full gap-1.5">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-3 flex-1 rounded-[6px]',
              index < sessions ? 'bg-green' : 'bg-meter-off',
            )}
          />
        ))}
      </div>
      {validUntil && <p className="text-[17px]">{validUntil}</p>}
      {action && <div className="mt-auto pt-3">{action}</div>}
    </section>
  )
}
