import type { ReactNode } from 'react'

import { LessonText } from '@/components/ui/LessonText'
import { cn } from '@/components/ui/cn'

/**
 * An Arabic word inside text in any language, with the right language, direction and font, so
 * screen readers pronounce it in Arabic and the letters stay joined.
 * `display` (El Messiri) for titles and decoration; `lesson` (Scheherazade New) for lesson
 * material with vowel marks; `inherit` keeps the surrounding font.
 * Never type a verse here from memory: verses come from a checked source.
 */
export function ArabicWord({
  font = 'inherit',
  className,
  children,
}: {
  font?: 'inherit' | 'display' | 'lesson'
  className?: string
  children: ReactNode
}) {
  if (font === 'lesson') return <LessonText className={className}>{children}</LessonText>
  return (
    <bdi lang="ar" dir="rtl" className={cn(font === 'display' && 'font-display', className)}>
      {children}
    </bdi>
  )
}
