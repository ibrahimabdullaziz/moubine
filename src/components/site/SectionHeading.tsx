import type { ReactNode } from 'react'

import { cn } from '@/components/ui/cn'

/**
 * A section title and its short description, with nothing small above the title.
 * Layouts from the home page:
 * - `stacked`: title alone, or the text under it ("Par quoi commencer ?").
 * - `split`: title on one side, text on the other, both aligned to the bottom
 *   ("Une vraie leçon, pas une vidéo"); they stack on mobile.
 * `lead`: in a stacked heading, the text is a lead paragraph, 19px and 20px under the title
 * ("Tout se passe sur WhatsApp"). A prop, not a caller's `gap-5`: `cn` does not merge classes.
 */
export function SectionHeading({
  title,
  description,
  layout = 'stacked',
  lead = false,
  tone = 'light',
  as: Tag = 'h2',
  id,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  layout?: 'stacked' | 'split'
  lead?: boolean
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
          : cn('flex flex-col', lead ? 'gap-5' : 'gap-[18px]'),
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
            layout === 'split'
              ? 'max-w-[28em] flex-[1_1_320px] text-[19px]'
              : cn('max-w-[30em]', lead && 'text-[19px]'),
          )}
        >
          {description}
        </p>
      )}
    </div>
  )
}
