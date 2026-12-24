import type { ReactNode } from 'react'

import { scheherazadeNew } from '@/design/lessonFont'

/**
 * Arabic lesson material with full vowel marks, in Scheherazade New. Always Arabic and right to
 * left, even inside a French page. Importing this component is what loads the lesson font.
 */
export function LessonText({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span lang="ar" dir="rtl" className={`${scheherazadeNew.variable} font-lesson ${className}`}>
      {children}
    </span>
  )
}
