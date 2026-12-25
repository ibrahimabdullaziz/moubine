import { getTranslations } from 'next-intl/server'

import { Logo } from '@/components/brand/Logo'
import { ChatBubble } from '@/components/site/ChatBubble'
import { SectionHeading } from '@/components/site/SectionHeading'
import { Icon } from '@/components/ui/Icon'
import type { Home } from '@/payload-types'

import { filled, isolateNumbers, rows } from './text'

type Step = { title: string; text: string }
type Message = { from: 'institute' | 'visitor'; text: string }

/**
 * Section 4, "Tout se passe sur WhatsApp": book, we confirm, the teacher calls; next to it the
 * conversation as real text (no phone picture), with placeholders instead of invented names.
 */
export async function WhatsAppSection({ home }: { home: Home }) {
  const t = await getTranslations('Home.whatsapp')
  const section = home.whatsapp
  const steps = rows<Step>(section?.steps, t.raw('steps') as Step[])
  const chat = rows<Message>(section?.chat, t.raw('chat') as Message[])

  return (
    <section className="bg-mint">
      <div className="mx-auto flex max-w-[1248px] flex-wrap items-center gap-x-[88px] gap-y-14 px-page py-section">
        <div className="flex min-w-0 flex-[1.25_1_320px] flex-col gap-5">
          <SectionHeading
            title={filled(section?.title, t('title'))}
            description={filled(section?.text, t('text'))}
            className="gap-5 [&>p]:text-[19px]"
          />
          <ol className="mt-5">
            {steps.map((step, index) => (
              <li key={index} className="flex gap-[22px] border-t border-line-on-mint py-5">
                <span
                  aria-hidden
                  className="w-[1.1em] flex-none font-display text-[34px] leading-[1.2] font-medium text-gold-dark"
                >
                  {index + 1}
                </span>
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-display text-[23px] leading-[1.3] font-medium ar:leading-[1.45]">
                    {step.title}
                  </h3>
                  <p className="text-muted">{isolateNumbers(step.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="mx-auto w-full max-w-[460px] min-w-0 flex-[1_1_300px] rounded-card bg-green p-3">
          <div className="flex items-center gap-3.5 px-3.5 pt-2.5 pb-5 text-paper">
            <Logo variant="mark" tone="dark" className="h-[46px]" />
            <span className="font-medium">{t('contact')}</span>
          </div>
          <div className="flex flex-col gap-3 rounded-[22px] bg-paper px-4 py-[22px]">
            {chat.map((message, index) => (
              <ChatBubble key={index} from={message.from}>
                {isolateNumbers(message.text)}
              </ChatBubble>
            ))}
            <div className="mt-1 flex items-center gap-3.5 self-stretch rounded-bubble bg-green px-[18px] py-3.5 text-paper">
              <Icon name="phone" size={26} className="text-gold" />
              <span className="flex-1 font-medium">{filled(section?.call, t('call'))}</span>
              <bdi className="text-base text-muted-on-dark">
                {filled(section?.callTime, t('callTime'))}
              </bdi>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
