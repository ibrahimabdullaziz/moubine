import Image from 'next/image'

import { cn } from './cn'

/**
 * A person's photo in a circle, or their initials when there is no photo. The name is given
 * once: as `alt` on the photo, or hidden from screen readers when the name is already written next
 * to it (`decorative`).
 */
export function Avatar({
  name,
  src,
  size = 48,
  decorative = false,
  className,
}: {
  name: string
  src?: string | null
  size?: number
  decorative?: boolean
  className?: string
}) {
  const box = cn('relative flex-none overflow-hidden rounded-full bg-mint', className)

  if (src) {
    return (
      <span className={box} style={{ width: size, height: size }}>
        <Image
          src={src}
          alt={decorative ? '' : name}
          fill
          sizes={`${size}px`}
          className="object-cover"
        />
      </span>
    )
  }

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      className={cn(box, 'flex items-center justify-center font-medium text-green')}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {initials(name)}
    </span>
  )
}

/** "Marie Dupont" → "MD", "محمد علي" → "مع". The brackets of a placeholder name are skipped. */
export function initials(name: string): string {
  const words = name.replace(/[[\]]/g, '').trim().split(/\s+/).filter(Boolean)
  return words
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toLocaleUpperCase()
}
