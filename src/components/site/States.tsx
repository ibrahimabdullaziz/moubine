import type { ReactNode } from 'react'

import { cn } from '@/components/ui/cn'
import { Icon } from '@/components/ui/Icon'

/**
 * What a list or a section shows when there is nothing yet, or when loading it failed. Each one
 * says what to do next and offers that one action: "Aucune séance prévue. Choisissez un horaire."
 * with a button to the booking screen. An error keeps what the visitor typed and offers to retry.
 */
export function EmptyState({
  title,
  text,
  action,
  className,
}: {
  title: ReactNode
  text: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-start gap-3 rounded-card bg-mint p-8', className)}>
      <h3 className="font-display text-2xl leading-[1.3] font-medium">{title}</h3>
      <p className="max-w-[34em]">{text}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({
  title,
  text,
  action,
  className,
}: {
  title: ReactNode
  text: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-start gap-3 rounded-card border-[1.5px] border-danger bg-white p-8',
        className,
      )}
    >
      <h3 className="flex items-center gap-3 font-display text-2xl leading-[1.3] font-medium">
        <Icon name="alert" size={26} className="text-danger" />
        {title}
      </h3>
      <p className="max-w-[34em]">{text}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  )
}
