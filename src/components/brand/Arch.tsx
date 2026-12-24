import Image from 'next/image'
import type { ReactNode } from 'react'

import { cn } from '@/components/ui/cn'

/**
 * The arch of the logo at any size: a half circle on top and straight sides, never pointed.
 * Drawn in the current text colour. `ratio` is height ÷ width (the designs use 1.25 and 1.36).
 *
 *   <Arch ratio={1.25} className="w-full text-green-light" />
 */
export function Arch({ ratio = 1.25, className }: { ratio?: number; className?: string }) {
  const height = 100 * ratio
  return (
    <svg aria-hidden viewBox={`0 0 100 ${height}`} className={cn('block', className)}>
      <path d={`M0 ${height}V50A50 50 0 0 1 100 50V${height}Z`} fill="currentColor" />
    </svg>
  )
}

/**
 * The arch at the bottom of a card lifts 22px while the card is hovered or focused (the Quran and
 * Arabic cards of the home page, plan 11). Put it on the arch, inside a link with `group`.
 */
export const archLift =
  'transition-transform duration-(--dur-2) ease-soft group-hover:-translate-y-[22px] group-focus-visible:-translate-y-[22px]'

/**
 * A card with an arch rising from its bottom edge, and the key value inside the arch: the chosen
 * time on the booking screen. `children` is the top of the card; `arch` goes inside the arch.
 *
 * `rise`: the arch rises and then its content appears, once, when the panel mounts. To play it
 * again when the time changes, give the panel a new `key` (plan 19).
 */
export function ArchPanel({
  tone = 'dark',
  arch,
  rise = false,
  className,
  children,
}: {
  tone?: 'dark' | 'warm'
  arch: ReactNode
  rise?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'relative flex flex-col gap-[18px] overflow-hidden rounded-card px-8 pt-9 pb-8',
        tone === 'dark' ? 'bg-green text-paper' : 'bg-gold-pale text-green',
        className,
      )}
    >
      {children}
      <div
        className={cn(
          'relative isolate -mx-8 mt-auto -mb-8 flex flex-col gap-1.5 px-8 pt-[116px] pb-8 text-center',
          rise &&
            '*:animate-rise-in [&>:not(svg)]:[animation-delay:var(--dur-2)] [&>:not(svg)]:[animation-duration:var(--dur-2)]',
        )}
      >
        {/* Centred by its physical left edge on purpose: the shape is symmetric in both directions. */}
        <Arch
          ratio={560 / 440}
          className={cn(
            'absolute top-0 left-1/2 -z-10 w-[440px] -translate-x-1/2',
            tone === 'dark' ? 'text-green-light' : 'text-arch-on-gold-pale',
          )}
        />
        {arch}
      </div>
    </div>
  )
}

/**
 * A photo cut to the arch, like the teacher on the home page (4:5). Without a photo yet, the
 * empty arch says what goes there, so the layout keeps its size.
 */
export function ArchPhoto({
  src,
  alt,
  placeholder,
  sizes = '(min-width: 1024px) 410px, 80vw',
  tone = 'warm',
  priority = false,
  className,
}: {
  src?: string | null
  /** Translated description of the photo. */
  alt: string
  /** Shown in the empty arch when there is no photo, e.g. "[Photo de l’enseignant]". */
  placeholder: string
  sizes?: string
  /** The surface it sits on: `warm` (gold-pale section), `dark` or `light`. */
  tone?: 'warm' | 'dark' | 'light'
  priority?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        // A 9999px radius on the two top corners is scaled down to half the width: a true half circle.
        'relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-t-full',
        tone === 'warm' && 'bg-arch-on-gold-pale text-green',
        tone === 'dark' && 'bg-green-light text-paper',
        tone === 'light' && 'bg-photo-slot text-green',
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <span className="px-6 text-center text-base">{placeholder}</span>
      )}
    </div>
  )
}
