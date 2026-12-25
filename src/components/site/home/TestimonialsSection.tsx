import { getTranslations } from 'next-intl/server'

import type { Home, Testimonial } from '@/payload-types'

import { filled } from './text'

/** Fewer than this many testimonials with written consent: the section is not shown at all. */
export const MIN_TESTIMONIALS = 3

/**
 * Section 9, real testimonials. Not in the design: shown only once at least three are recorded
 * with written consent (the query and the access rule both require it). Laid out like the FAQ:
 * the title on one side, the quotes on the other, separated by the same thin lines.
 */
export async function TestimonialsSection({
  home,
  testimonials,
}: {
  home: Home
  testimonials: Testimonial[]
}) {
  if (testimonials.length < MIN_TESTIMONIALS) return null
  const t = await getTranslations('Home.testimonials')
  const labels = await getTranslations('CourseLabels.relation')

  return (
    <section className="mx-auto flex max-w-[1248px] flex-wrap gap-x-[88px] gap-y-10 px-page py-section">
      <div className="flex-[1_1_240px]">
        <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
          {filled(home.testimonials?.title, t('title'))}
        </h2>
      </div>
      <div className="min-w-0 flex-[2.2_1_320px]">
        {testimonials.slice(0, 6).map((item) => (
          <figure key={item.id} className="border-t border-line py-[22px]">
            <blockquote className="max-w-[34em] text-xl">{item.quote}</blockquote>
            <figcaption className="mt-2 text-muted">
              {item.name}
              {item.relation ? `, ${labels(item.relation)}` : ''}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
