import { getTranslations } from 'next-intl/server'
import Image from 'next/image'

import { SectionHeading } from '@/components/site/SectionHeading'
import { scheherazadeNew } from '@/design/lessonFont'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/components/ui/cn'
import type { Home } from '@/payload-types'

import { filled, rows } from './text'

type Step = { title: string; text: string }

/** Zero-width joiner: keeps the letters joined across the coloured span. */
const ZWJ = '\u200d'

/** The word with the teacher's coloured letters (`mark`), joined to their neighbours. */
function MarkedWord({ word, mark }: { word: string; mark: string }) {
  const at = mark ? word.indexOf(mark) : -1
  if (at < 0) return word
  return (
    <>
      {word.slice(0, at) + ZWJ}
      <span className="text-gold-dark">{ZWJ + mark}</span>
      {word.slice(at + mark.length)}
    </>
  )
}

/**
 * Section 3, "Une vraie leçon, pas une vidéo": what the student sees during a WhatsApp video call
 * (a word, the teacher's correction, the teacher and themselves), then the three stages of a lesson.
 */
export async function LessonSection({
  home,
  teacherPhoto,
}: {
  home: Home
  teacherPhoto: string | null
}) {
  const t = await getTranslations('Home')
  const lesson = home.lesson
  const word = filled(lesson?.word, t('lesson.word'))
  const steps = rows<Step>(lesson?.steps, t.raw('lesson.steps') as Step[])

  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1248px] px-page py-section">
        <SectionHeading
          layout="split"
          title={filled(lesson?.title, t('lesson.title'))}
          description={filled(lesson?.text, t('lesson.text'))}
          className="mb-12"
        />
        <div className="flex flex-wrap gap-3 rounded-card bg-green p-3">
          <div className="flex min-h-[clamp(340px,30vw,420px)] min-w-0 flex-[2.4_1_300px] flex-col items-center justify-between gap-2 rounded-[22px] bg-paper p-[clamp(18px,2vw,28px)]">
            <p className="self-start text-base text-muted">
              {filled(lesson?.gloss, t('lesson.gloss'))}
            </p>
            <div
              lang="ar"
              dir="rtl"
              role="img"
              aria-label={word}
              className={cn(
                scheherazadeNew.variable,
                'font-lesson text-[clamp(120px,14vw,210px)] leading-[1.6] whitespace-nowrap text-green',
              )}
            >
              <MarkedWord word={word} mark={filled(lesson?.mark, t('lesson.mark'))} />
            </div>
            <p className="rounded-2xl bg-gold-pale px-[22px] py-3 text-center">
              {filled(lesson?.note, t('lesson.note'))}
            </p>
          </div>
          <div className="flex min-w-0 flex-[1_1_240px] flex-wrap gap-3">
            <div className="relative flex min-h-[clamp(150px,15vw,220px)] flex-[1.5_1_clamp(140px,20vw,300px)] items-center justify-center overflow-hidden rounded-[22px] bg-photo-slot text-center text-base text-green">
              {teacherPhoto ? (
                <Image
                  src={teacherPhoto}
                  alt={t('teacherPhoto')}
                  fill
                  sizes="(min-width: 1024px) 300px, 50vw"
                  className="object-cover"
                />
              ) : (
                t('teacherPhoto')
              )}
            </div>
            <div className="flex min-h-[150px] flex-[1_1_clamp(140px,20vw,300px)] flex-col items-center justify-center gap-2 rounded-[22px] bg-green-light text-paper">
              <Icon name="person" size={40} strokeWidth={1.5} className="text-gold" />
              <span>{filled(lesson?.you, t('lesson.you'))}</span>
            </div>
          </div>
        </div>
        <ol className="mt-14 flex flex-wrap gap-x-10 gap-y-8">
          {steps.map((step, index) => (
            <li
              key={index}
              className="flex flex-[1_1_200px] flex-col gap-1.5 border-t-2 border-green pt-[18px]"
            >
              <h3 className="font-display text-2xl leading-[1.3] font-medium ar:leading-[1.45]">
                {step.title}
              </h3>
              <p className="text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
