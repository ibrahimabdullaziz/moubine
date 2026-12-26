import type { ReactNode } from 'react'

import { Arch } from '@/components/brand/Arch'
import { OpenBook } from '@/components/brand/OpenBook'
import { Breadcrumb, type Crumb } from '@/components/site/shell/Breadcrumb'

/**
 * The top of a course or subject page (Course.html): the breadcrumb, the title, one sentence, the
 * booking button and the question button on one side; on the other, Arabic letters over the open
 * book inside the arch. Decorative letters are still read out once, from `aria-label`.
 */
export function PageHero({
  crumbs,
  title,
  lead,
  actions,
  archText,
}: {
  crumbs: readonly Crumb[]
  title: ReactNode
  lead?: ReactNode
  actions: ReactNode
  archText?: string | null
}) {
  return (
    <section className="bg-green text-paper">
      <div className="mx-auto flex max-w-[1248px] flex-wrap items-center gap-x-20 gap-y-12 px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(56px,7vw,104px)]">
        <div className="flex min-w-0 flex-[1.5_1_340px] flex-col items-start gap-6">
          <Breadcrumb tone="dark" items={crumbs} />
          <h1 className="font-display text-[clamp(38px,4.8vw,68px)] leading-[1.1] font-normal text-balance ar:leading-[1.3]">
            {title}
          </h1>
          {lead && <p className="max-w-[30em] text-xl text-muted-on-dark">{lead}</p>}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-1.5">{actions}</div>
        </div>
        <div className="mx-auto w-full max-w-[400px] min-w-0 flex-[1_1_300px]">
          <div className="relative flex aspect-[4/5] flex-col items-center justify-center pt-[12%]">
            <Arch ratio={500 / 400} className="absolute inset-0 size-full text-green-light" />
            {archText && (
              <span
                lang="ar"
                dir="rtl"
                role="img"
                aria-label={archText}
                className="relative font-display text-[clamp(80px,8vw,116px)] leading-[1.5] text-gold"
              >
                {archText}
              </span>
            )}
            <OpenBook className="relative w-[46%]" />
          </div>
        </div>
      </div>
    </section>
  )
}
