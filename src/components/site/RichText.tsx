import type { DefaultNodeTypes, SerializedBlockNode } from '@payloadcms/richtext-lexical'
import {
  type JSXConvertersFunction,
  LinkJSXConverter,
  RichText as LexicalRichText,
} from '@payloadcms/richtext-lexical/react'
import { getTranslations } from 'next-intl/server'

import { ArabicWord } from '@/components/site/ArabicWord'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/components/ui/cn'
import { LessonText } from '@/components/ui/LessonText'
import { headingsOf } from '@/domain/content/blog'
import { localizedPath } from '@/i18n/alternates'
import type { Locale } from '@/i18n/locales'

import { courseHref } from './courses/links'

function plainText(node: { text?: string; children?: unknown[] }): string {
  if (typeof node.text === 'string') return node.text
  return (node.children ?? []).map((child) => plainText(child as never)).join('')
}

/** The editor state as Payload stores it, without depending on Lexical's own types here. */
export type RichTextData = { root: { children: unknown[] } } & Record<string, unknown>

/** False for an empty editor: no node, or one empty paragraph. */
export function hasRichText(data: unknown): data is RichTextData {
  const children = (data as RichTextData | null | undefined)?.root?.children
  if (!Array.isArray(children) || children.length === 0) return false
  return children.some((node) => {
    const inner = (node as { children?: unknown[]; type?: string }).children
    return (node as { type?: string }).type !== 'paragraph' || (inner?.length ?? 0) > 0
  })
}

type Doc = { slug?: string | null; subject?: unknown } | string | null | undefined
type LinkDoc = { relationTo?: string; value?: Doc }

/** An internal link from the editor to the page of the document it points to, in this language. */
function internalHref(doc: LinkDoc | undefined, locale: Locale): string {
  const value = doc?.value
  const slug = typeof value === 'object' ? value?.slug : null
  if (!slug) return localizedPath('/', locale)
  switch (doc?.relationTo) {
    case 'posts':
      return localizedPath('/blog/[slug]', locale, slug)
    case 'pages':
      return localizedPath('/[slug]', locale, slug)
    case 'teachers':
      return localizedPath('/teachers/[slug]', locale, slug)
    case 'subjects':
      return localizedPath('/courses/[subject]', locale, slug)
    case 'courses': {
      const href = courseHref(value as Parameters<typeof courseHref>[0])
      return href
        ? localizedPath(href.pathname, locale, href.params)
        : localizedPath('/courses', locale)
    }
    default:
      return localizedPath('/', locale)
  }
}

type AyahFields = {
  text: string
  surah: number
  fromAyah: number
  toAyah?: number | null
  translation?: string | null
  source: string
  reviewed?: boolean | null
}

/** A verse, shown only once the teacher has ticked it as checked against its source. */
async function Ayah({ fields }: { fields: AyahFields }) {
  if (!fields.reviewed) return null
  const t = await getTranslations('RichText')
  const reference =
    fields.toAyah && fields.toAyah !== fields.fromAyah
      ? t('ayahRange', { surah: fields.surah, from: fields.fromAyah, to: fields.toAyah })
      : t('ayahOne', { surah: fields.surah, from: fields.fromAyah })
  return (
    <figure className="my-8 rounded-panel bg-white p-7">
      <blockquote>
        <LessonText className="block text-[28px] leading-[2]">{fields.text}</LessonText>
        {fields.translation && <p className="mt-3 text-muted">{fields.translation}</p>}
      </blockquote>
      <figcaption className="mt-3 text-base text-muted">
        {reference} · {fields.source}
      </figcaption>
    </figure>
  )
}

async function BookButton({ label, course }: { label?: string | null; course?: unknown }) {
  const t = await getTranslations('Shell')
  const slug = typeof course === 'object' ? (course as { slug?: string | null })?.slug : null
  return (
    <p className="my-6">
      <ButtonLink
        href={slug ? { pathname: '/book', query: { course: slug } } : '/book'}
        {...track('book', { location: 'article' })}
      >
        {label || t('book')}
      </ButtonLink>
    </p>
  )
}

async function WhatsAppButton({
  label,
  message,
}: {
  label?: string | null
  message?: string | null
}) {
  const t = await getTranslations('Shell')
  return (
    <p className="my-6">
      <WhatsAppLink
        message={message ?? undefined}
        tracking={track('whatsapp', { location: 'article' })}
      >
        {label || t('whatsapp')}
      </WhatsAppLink>
    </p>
  )
}

type Block = SerializedBlockNode<{ blockName?: string | null } & Record<string, unknown>>

type HeadingNode = {
  tag: string
  children?: unknown[]
}

function converters(
  locale: Locale,
  ids: Map<string, string[]>,
): JSXConvertersFunction<DefaultNodeTypes | Block> {
  return ({ defaultConverters }) => ({
    ...defaultConverters,
    // h2 and h3 carry the address the article's table of contents links to.
    heading: ({ node, nodesToJSX }) => {
      const heading = node as unknown as HeadingNode
      const Tag = heading.tag as 'h2' | 'h3' | 'h4'
      const children = nodesToJSX({ nodes: heading.children as never })
      const text = plainText(heading)
      const id = Tag === 'h4' ? undefined : ids.get(text)?.shift()
      return <Tag id={id}>{children}</Tag>
    },
    ...LinkJSXConverter({
      internalDocToHref: ({ linkNode }) => internalHref(linkNode.fields.doc as LinkDoc, locale),
    }),
    blocks: {
      arabicWord: ({ node }: { node: Block }) => {
        const { word, transliteration, meaning } = node.fields as unknown as {
          word: string
          transliteration?: string | null
          meaning: string
        }
        return (
          <p>
            <ArabicWord font="display" className="text-[1.4em]">
              {word}
            </ArabicWord>
            {transliteration && <i className="ms-2">{transliteration}</i>}
            <span className="ms-2 text-muted">{meaning}</span>
          </p>
        )
      },
      ayah: ({ node }: { node: Block }) => <Ayah fields={node.fields as unknown as AyahFields} />,
      callout: ({ node }: { node: Block }) => {
        const { tone, title, text } = node.fields as unknown as {
          tone: 'info' | 'tip' | 'example' | 'warning'
          title?: string | null
          text: string
        }
        return (
          <aside
            className={cn(
              'my-8 rounded-panel p-7',
              tone === 'info' && 'bg-mint',
              (tone === 'tip' || tone === 'example') && 'bg-gold-pale',
              tone === 'warning' && 'border-2 border-gold-dark',
            )}
          >
            {title && <p className="font-display text-[22px] font-medium">{title}</p>}
            <p>{text}</p>
          </aside>
        )
      },
      bookButton: ({ node }: { node: Block }) => {
        const { label, course } = node.fields as unknown as {
          label?: string | null
          course?: unknown
        }
        return <BookButton label={label} course={course} />
      },
      whatsappButton: ({ node }: { node: Block }) => {
        const { label, message } = node.fields as unknown as {
          label?: string | null
          message?: string | null
        }
        return <WhatsAppButton label={label} message={message} />
      },
    },
  })
}

/**
 * A long text from the admin panel (a course's or a subject's text, later articles): the page
 * owns the h1, so the editor offers h2 to h4; Arabic words, checked verses, callouts and buttons
 * come from the editor's blocks. Body text keeps the page's size and line height.
 */
export function RichText({
  data,
  locale,
  className,
}: {
  data: RichTextData
  locale: Locale
  className?: string
}) {
  // The addresses of the headings, in order, are the table of contents' (see headingsOf).
  const ids = new Map<string, string[]>()
  for (const heading of headingsOf(data)) {
    ids.set(heading.text, [...(ids.get(heading.text) ?? []), heading.id])
  }
  return (
    <LexicalRichText
      data={data as never}
      converters={converters(locale, ids)}
      disableIndent
      disableTextAlign
      className={cn(
        'max-w-[38em] text-lg',
        '[&_h2]:mt-12 [&_h2]:mb-4 [&_h2]:font-display [&_h2]:text-[clamp(28px,2.6vw,36px)] [&_h2]:leading-[1.25] [&_h2]:font-normal ar:[&_h2]:leading-[1.4]',
        '[&_h3]:mt-9 [&_h3]:mb-3 [&_h3]:font-display [&_h3]:text-[26px] [&_h3]:leading-[1.3] [&_h3]:font-medium ar:[&_h3]:leading-[1.45]',
        '[&_h4]:mt-7 [&_h4]:mb-2 [&_h4]:font-medium',
        '[&_ol]:my-4 [&_ol]:list-decimal [&_ol]:ps-6 [&_p]:my-4 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:ps-6',
        '[&_a]:underline [&_a]:underline-offset-4 [&_blockquote]:border-s-2 [&_blockquote]:border-line [&_blockquote]:ps-5',
        '[&>:first-child]:mt-0',
        className,
      )}
    />
  )
}
