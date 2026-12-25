import type { ComponentProps, ReactNode } from 'react'

import { ArchPhoto } from '@/components/brand/Arch'
import { cn } from '@/components/ui/cn'
import { Link } from '@/i18n/navigation'

type Href = ComponentProps<typeof Link>['href']

/**
 * A course in a list (home "Les cours", course page "Et après ?"): a row with a line on top,
 * the course name and who it is for. The whole row is the link. Lay rows out in a grid; no card
 * background, as in the design.
 */
export function CourseCard({
  href,
  title,
  audience,
  headingLevel = 3,
  className,
}: {
  href: Href
  title: ReactNode
  audience: ReactNode
  headingLevel?: 2 | 3 | 4
  className?: string
}) {
  const Heading = `h${headingLevel}` as const
  return (
    <Link
      href={href}
      className={cn(
        'group flex flex-col gap-1 border-t border-line py-[clamp(18px,1.9vw,26px)] text-green',
        className,
      )}
    >
      <Heading className="font-display text-[25px] leading-[1.4] font-medium group-hover:underline group-hover:decoration-1 group-hover:underline-offset-[6px]">
        {title}
      </Heading>
      <span className="text-muted">{audience}</span>
    </Link>
  )
}

/**
 * The teacher next to their photo in the arch (home "Toujours la même personne en face de vous").
 * `bio` and `credentials` come from the admin panel; until then they stay as bracketed placeholders.
 * `action` is usually a `WhatsAppLink` ("Lui poser une question").
 */
export function TeacherCard({
  title,
  bio,
  credentials,
  photo,
  photoAlt,
  photoPlaceholder,
  action,
  headingLevel = 2,
  className,
}: {
  title: ReactNode
  bio: ReactNode
  credentials?: ReactNode
  photo?: string | null
  photoAlt: string
  photoPlaceholder: string
  action?: ReactNode
  headingLevel?: 2 | 3
  className?: string
}) {
  const Heading = `h${headingLevel}` as const
  return (
    <div className={cn('flex flex-wrap items-center gap-x-24 gap-y-9', className)}>
      <ArchPhoto
        src={photo}
        alt={photoAlt}
        placeholder={photoPlaceholder}
        className="w-full max-w-[clamp(250px,29vw,410px)] min-w-0 flex-[1_1_260px]"
      />
      <div className="flex min-w-0 flex-[1.3_1_320px] flex-col items-start gap-[22px]">
        <Heading className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
          {title}
        </Heading>
        <p className="max-w-[28em] text-xl">{bio}</p>
        {credentials && <p className="text-muted">{credentials}</p>}
        {action}
      </div>
    </div>
  )
}

/**
 * A package on the pricing grid. `featured` is the recommended one: dark, larger, and the only
 * filled button of the section; the others are plain with a text link, as in the design.
 * `price` is a `PriceTag`.
 */
export function PackageCard({
  name,
  price,
  note,
  action,
  featured = false,
  className,
}: {
  name: ReactNode
  price: ReactNode
  note: ReactNode
  action: ReactNode
  featured?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-start gap-2.5 px-10',
        featured
          ? 'rounded-card bg-green py-[clamp(36px,4.2vw,60px)] text-paper'
          : 'border-y border-line py-[clamp(28px,3.2vw,44px)] text-green',
        className,
      )}
    >
      <h3 className="font-display text-[28px] leading-[1.3] font-medium ar:leading-[1.45]">
        {name}
      </h3>
      {price}
      <p className={cn('mb-[18px] text-[17px]', featured ? 'text-muted-on-dark' : 'text-muted')}>
        {note}
      </p>
      {action}
    </div>
  )
}

/**
 * An article in a list (blog, "À lire aussi"). No screen for it in docs/design: built from the
 * course row, with the topic above the title in gold-dark and the review date below.
 */
export function PostCard({
  href,
  topic,
  title,
  excerpt,
  date,
  headingLevel = 3,
  className,
}: {
  href: Href
  topic?: ReactNode
  title: ReactNode
  excerpt?: ReactNode
  /** Already formatted, e.g. "Relu le 12 janvier 2027". */
  date?: ReactNode
  headingLevel?: 2 | 3 | 4
  className?: string
}) {
  const Heading = `h${headingLevel}` as const
  return (
    <article className={cn('relative flex flex-col gap-2 border-t border-line py-6', className)}>
      {topic && <p className="text-base font-medium text-gold-dark">{topic}</p>}
      <Heading className="font-display text-2xl leading-[1.35] font-medium">
        <Link
          href={href}
          className="underline-offset-[6px] after:absolute after:inset-0 hover:underline hover:decoration-1"
        >
          {title}
        </Link>
      </Heading>
      {excerpt && <p className="text-muted">{excerpt}</p>}
      {date && <p className="text-base text-muted">{date}</p>}
    </article>
  )
}
