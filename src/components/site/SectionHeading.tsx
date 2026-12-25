import type { ReactNode } from 'react'

import { cn } from '@/components/ui/cn'

/**
 * A section title and its short description, with nothing small above the title.
 * Layouts from the home page:
 * - `stacked`: title alone, or the text under it ("Par quoi commencer ?").
 * - `split`: title on one side, text on the other, both aligned to the bottom
 *   ("Une vraie leçon, pas une vidéo"); they stack on mobile.
 */
export function SectionHeading({
  title,
  description,
  layout = 'stacked',
  tone = 'light',
  as: Tag = 'h2',
  id,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  layout?: 'stacked' | 'split'
  tone?: 'light' | 'dark'
  as?: 'h1' | 'h2' | 'h3'
  id?: string
  className?: string
}) {
  const text = tone === 'light' ? 'text-muted' : 'text-muted-on-dark'
  return (
    <div
      className={cn(
        layout === 'split'
          ? 'flex flex-wrap items-end justify-between gap-x-16 gap-y-4'
          : 'flex flex-col gap-[18px]',
        className,
      )}
    >
      <Tag
        id={id}
        className={cn(
          'font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]',
          tone === 'light' ? 'text-green' : 'text-paper',
          layout === 'split' && 'flex-[1_1_320px]',
        )}
      >
        {title}
      </Tag>
      {description && (
        <p
          className={cn(
            text,
            layout === 'split' ? 'max-w-[28em] flex-[1_1_320px] text-[19px]' : 'max-w-[30em]',
          )}
        >
          {description}
        </p>
      )}
    </div>
  )
}
