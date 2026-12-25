import { getTranslations } from 'next-intl/server'

import { Accordion } from '@/components/ui/Accordion'
import type { Faq, Home } from '@/payload-types'

import { pickFaqs } from './pick'
import { filled } from './text'

/**
 * Section 10, "Questions fréquentes": five questions on <details>, the first one open. The
 * answers are in the HTML even when closed, for search engines and answer engines.
 */
export async function FaqSection({ home, faqs }: { home: Home; faqs: Faq[] }) {
  const t = await getTranslations('Home.faq')
  const shown = pickFaqs(home, faqs)
  if (!shown.length) return null

  return (
    <section className="bg-white">
      <div className="mx-auto flex max-w-[1248px] flex-wrap gap-x-[88px] gap-y-10 px-page py-section">
        <div className="flex-[1_1_240px]">
          <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
            {filled(home.faq?.title, t('title'))}
          </h2>
        </div>
        <Accordion
          className="min-w-0 flex-[2.2_1_320px]"
          items={shown.map((faq, index) => ({
            id: `faq-${faq.id}`,
            question: faq.question,
            answer: <p>{faq.answer}</p>,
            open: index === 0,
          }))}
        />
      </div>
    </section>
  )
}
