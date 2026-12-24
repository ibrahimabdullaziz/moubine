import { cn } from './cn'

/**
 * A still placeholder that holds the exact size of content that is loading, so nothing jumps
 * when it arrives. No pulse: nothing moves on the screen without the visitor doing something.
 * Give it the final size (`h-[54px] w-26` for a time slot). The surrounding region carries
 * `aria-busy`; the skeleton itself is hidden from screen readers.
 */
export function Skeleton({
  shape = 'block',
  tone = 'light',
  className,
}: {
  shape?: 'block' | 'pill' | 'text' | 'circle'
  tone?: 'light' | 'dark'
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'block',
        tone === 'light' ? 'bg-line/60' : 'bg-green-light',
        shape === 'block' && 'rounded-panel',
        shape === 'pill' && 'rounded-pill',
        shape === 'text' && 'h-[1em] rounded-[6px]',
        shape === 'circle' && 'rounded-full',
        className,
      )}
    />
  )
}
