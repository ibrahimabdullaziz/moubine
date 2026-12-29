import {
  BlocksFeature,
  FixedToolbarFeature,
  HeadingFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import type { Block, RichTextField } from 'payload'

import { t } from '@/i18n/admin'

/** An Arabic word inside a French or English text, with how it reads and what it means. */
const ArabicWordBlock: Block = {
  slug: 'arabicWord',
  labels: { singular: t('blocks.arabicWord.label'), plural: t('blocks.arabicWord.label') },
  fields: [
    {
      name: 'word',
      type: 'text',
      required: true,
      label: t('blocks.arabicWord.word'),
      admin: { rtl: true },
    },
    { name: 'transliteration', type: 'text', label: t('blocks.arabicWord.transliteration') },
    { name: 'meaning', type: 'textarea', required: true, label: t('blocks.arabicWord.meaning') },
  ],
}

/**
 * A verse with its reference. The text is pasted from a verified source and checked by the
 * teacher (never typed from memory): the site shows it only once `reviewed` is ticked (plan 16).
 */
const AyahBlock: Block = {
  slug: 'ayah',
  labels: { singular: t('blocks.ayah.label'), plural: t('blocks.ayah.label') },
  admin: { group: t('blocks.groups.quran') },
  fields: [
    {
      name: 'text',
      type: 'textarea',
      required: true,
      label: t('blocks.ayah.text'),
      admin: { rtl: true, description: t('blocks.ayah.textDescription') },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'surah',
          type: 'number',
          required: true,
          min: 1,
          max: 114,
          label: t('blocks.ayah.surah'),
        },
        {
          name: 'fromAyah',
          type: 'number',
          required: true,
          min: 1,
          max: 286,
          label: t('blocks.ayah.fromAyah'),
        },
        { name: 'toAyah', type: 'number', min: 1, max: 286, label: t('blocks.ayah.toAyah') },
      ],
    },
    { name: 'translation', type: 'textarea', label: t('blocks.ayah.translation') },
    {
      name: 'source',
      type: 'text',
      required: true,
      label: t('blocks.ayah.source'),
      admin: { description: t('blocks.ayah.sourceDescription') },
    },
    {
      name: 'reviewed',
      type: 'checkbox',
      defaultValue: false,
      label: t('blocks.ayah.reviewed'),
      admin: { description: t('blocks.ayah.reviewedDescription') },
    },
  ],
}

const CalloutBlock: Block = {
  slug: 'callout',
  labels: { singular: t('blocks.callout.label'), plural: t('blocks.callout.label') },
  fields: [
    {
      name: 'tone',
      type: 'select',
      required: true,
      defaultValue: 'info',
      label: t('blocks.callout.tone'),
      options: (['info', 'tip', 'example', 'warning'] as const).map((value) => ({
        value,
        label: t(`blocks.callout.tones.${value}`),
      })),
    },
    { name: 'title', type: 'text', label: t('blocks.callout.title') },
    { name: 'text', type: 'textarea', required: true, label: t('blocks.callout.text') },
  ],
}

const BookButtonBlock: Block = {
  slug: 'bookButton',
  labels: { singular: t('blocks.bookButton.label'), plural: t('blocks.bookButton.label') },
  fields: [
    {
      name: 'label',
      type: 'text',
      label: t('blocks.bookButton.buttonLabel'),
      admin: { description: t('blocks.bookButton.buttonLabelDescription') },
    },
    {
      name: 'course',
      type: 'relationship',
      relationTo: 'courses',
      label: t('blocks.bookButton.course'),
      admin: { description: t('blocks.bookButton.courseDescription') },
    },
  ],
}

/** Opens WhatsApp with a message ready; the institute's number comes from the settings. */
const WhatsAppButtonBlock: Block = {
  slug: 'whatsappButton',
  labels: { singular: t('blocks.whatsappButton.label'), plural: t('blocks.whatsappButton.label') },
  fields: [
    {
      name: 'label',
      type: 'text',
      label: t('blocks.whatsappButton.buttonLabel'),
      admin: { description: t('blocks.whatsappButton.buttonLabelDescription') },
    },
    {
      name: 'message',
      type: 'textarea',
      label: t('blocks.whatsappButton.message'),
      admin: { description: t('blocks.whatsappButton.messageDescription') },
    },
  ],
}

export const RICH_TEXT_BLOCKS = [
  ArabicWordBlock,
  AyahBlock,
  CalloutBlock,
  BookButtonBlock,
  WhatsAppButtonBlock,
]

/** The editor for long texts: headings from h2 (the page owns the h1) and the blocks above. */
export const contentEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter((feature) => feature.key !== 'heading'),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    FixedToolbarFeature(),
    BlocksFeature({ blocks: RICH_TEXT_BLOCKS }),
  ],
})

/** A long, translated text with the content blocks. */
export function richTextField(
  name: string,
  label: RichTextField['label'],
  options: Partial<Pick<RichTextField, 'required' | 'admin'>> = {},
): RichTextField {
  return { name, type: 'richText', localized: true, label, editor: contentEditor, ...options }
}
