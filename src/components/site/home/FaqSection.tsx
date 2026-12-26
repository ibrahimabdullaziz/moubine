import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { Accordion } from '@/components/ui/Accordion'
import type { Faq, Home } from '@/payload-types'

import { pickFaqs } from './pick'
import { filled } from './text'

/**
 * Questions on <details>, the first one open, the title beside them (home "Questions fréquentes",
 * course "Questions sur ce cours"). The answers are in the HTML even when closed, for search
 * engines and answer engines.
 */
export function FaqList({ title, faqs }: { title: ReactNode; faqs: Faq[] }) {
  if (!faqs.length) return null
  return (
    <section className="bg-white">
      <div className="mx-auto flex max-w-[1248px] flex-wrap gap-x-[88px] gap-y-10 px-page py-section">
        <div className="flex-[1_1_240px]">
          <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
            {title}
          </h2>
        </div>
        <Accordion
          className="min-w-0 flex-[2.2_1_320px]"
          items={faqs.map((faq, index) => ({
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

/** Section 10 of the home page: the five questions picked in the panel. */
export async function FaqSection({ home, faqs }: { home: Home; faqs: Faq[] }) {
  const t = await getTranslations('Home.faq')
  return <FaqList title={filled(home.faq?.title, t('title'))} faqs={pickFaqs(home, faqs)} />
}
