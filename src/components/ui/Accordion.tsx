import type { ReactNode } from 'react'

import { cn } from './cn'
import { Icon } from './Icon'

/**
 * Questions and answers from the home page FAQ, on the native <details>: no JavaScript, the
 * keyboard and screen readers work by themselves, and the answers are in the HTML for search
 * engines even when closed. The arrow turns in 260ms; the answer opens at once.
 */
export function Accordion({
  items,
  headingLevel = 3,
  tone = 'light',
  className,
}: {
  items: { id: string; question: ReactNode; answer: ReactNode; open?: boolean }[]
  /** The question is a heading of this level inside the summary, for the page outline. */
  headingLevel?: 2 | 3 | 4
  tone?: 'light' | 'dark'
  className?: string
}) {
  const Heading = `h${headingLevel}` as const
  return (
    <div className={className}>
      {items.map((item) => (
        <details
          key={item.id}
          id={item.id}
          open={item.open}
          className={cn(
            'group border-t py-[22px]',
            tone === 'light' ? 'border-line' : 'border-line-on-dark',
          )}
        >
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 [&::-webkit-details-marker]:hidden">
            <Heading className="font-display text-[22px] leading-[1.45] font-medium">
              {item.question}
            </Heading>
            <Icon
              name="chevron-down"
              strokeWidth={2}
              className={cn(
                'transition-transform duration-(--dur-2) ease-soft group-open:rotate-180',
                tone === 'light' ? 'text-gold-dark' : 'text-gold',
              )}
            />
          </summary>
          <div
            className={cn(
              'mt-2.5 max-w-[38em]',
              tone === 'light' ? 'text-muted' : 'text-muted-on-dark',
            )}
          >
            {item.answer}
          </div>
        </details>
      ))}
    </div>
  )
}
