import type { Block } from 'payload'

import { AUDIENCES } from '@/collections/options'
import { t } from '@/i18n/admin'

import { contentEditor } from './richText'

const TextBlock: Block = {
  slug: 'text',
  labels: { singular: t('blocks.text.label'), plural: t('blocks.text.label') },
  fields: [
    {
      name: 'body',
      type: 'richText',
      required: true,
      editor: contentEditor,
      label: t('blocks.text.body'),
    },
  ],
}

const ImageTextBlock: Block = {
  slug: 'imageText',
  labels: { singular: t('blocks.imageText.label'), plural: t('blocks.imageText.label') },
  fields: [
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      required: true,
      label: t('blocks.imageText.image'),
    },
    {
      name: 'body',
      type: 'richText',
      required: true,
      editor: contentEditor,
      label: t('blocks.text.body'),
    },
    {
      name: 'imageSide',
      type: 'select',
      required: true,
      defaultValue: 'start',
      label: t('blocks.imageText.imageSide'),
      options: (['start', 'end'] as const).map((value) => ({
        value,
        label: t(`blocks.imageText.sides.${value}`),
      })),
    },
  ],
}

const FaqsBlock: Block = {
  slug: 'faqs',
  labels: { singular: t('blocks.faqs.label'), plural: t('blocks.faqs.label') },
  fields: [
    { name: 'title', type: 'text', label: t('blocks.sectionTitle') },
    {
      name: 'items',
      type: 'relationship',
      relationTo: 'faqs',
      hasMany: true,
      required: true,
      label: t('blocks.faqs.items'),
    },
  ],
}

const BookingCtaBlock: Block = {
  slug: 'bookingCta',
  labels: { singular: t('blocks.bookingCta.label'), plural: t('blocks.bookingCta.label') },
  fields: [
    { name: 'title', type: 'text', required: true, label: t('blocks.sectionTitle') },
    { name: 'text', type: 'textarea', label: t('blocks.bookingCta.text') },
    {
      name: 'buttonLabel',
      type: 'text',
      label: t('blocks.bookButton.buttonLabel'),
      admin: { description: t('blocks.bookButton.buttonLabelDescription') },
    },
  ],
}

/** Chosen courses, or every published course of a subject or audience when none is chosen. */
const CourseListBlock: Block = {
  slug: 'courseList',
  labels: { singular: t('blocks.courseList.label'), plural: t('blocks.courseList.label') },
  fields: [
    { name: 'title', type: 'text', label: t('blocks.sectionTitle') },
    {
      name: 'courses',
      type: 'relationship',
      relationTo: 'courses',
      hasMany: true,
      label: t('blocks.courseList.courses'),
      admin: { description: t('blocks.courseList.coursesDescription') },
    },
    { name: 'subject', type: 'relationship', relationTo: 'subjects', label: t('fields.subject') },
    {
      name: 'audience',
      type: 'select',
      label: t('fields.audience'),
      options: AUDIENCES.map((value) => ({ value, label: t(`options.audience.${value}`) })),
    },
  ],
}

/** The few blocks a page may be built from, so every page keeps the approved design. */
export const PAGE_BLOCKS = [TextBlock, ImageTextBlock, FaqsBlock, BookingCtaBlock, CourseListBlock]
