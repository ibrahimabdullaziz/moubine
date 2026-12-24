import { cn } from '@/components/ui/cn'

import { BookShape } from './Shapes'

/**
 * The open mushaf under a letter: the big letter of the home ring and the letters of the course
 * hero. Decorative. Paper on dark backgrounds, green on light ones. Size it with a width class;
 * the letter above it usually sets the width (`w-[46%]` in the course arch).
 */
export function OpenBook({
  tone = 'dark',
  className,
}: {
  tone?: 'dark' | 'light'
  className?: string
}) {
  return (
    <BookShape className={cn('h-auto', tone === 'dark' ? 'text-paper' : 'text-green', className)} />
  )
}
