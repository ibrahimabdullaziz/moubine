import type { GlobalConfig } from 'payload'

import { anyone, isLoggedInField, isOwner } from '@/access'
import { integerField } from '@/fields/number'
import { validateHttpsUrl, validatePhone } from '@/fields/validators'
import { revalidateSharedGlobal } from '@/hooks/revalidate'
import { watchTransferDetails } from '@/hooks/transferDetails'
import { t, type AdminKey } from '@/i18n/admin'

const SOCIAL = ['facebook', 'instagram', 'youtube', 'tiktok'] as const

/**
 * Values the client changes without a developer. Empty fields stay empty until the client
 * gives the real value: no invented numbers or hours.
 */
export const Settings: GlobalConfig = {
  slug: 'settings',
  label: t('settings.label'),
  admin: { group: t('groups.settings') },
  access: {
    read: anyone,
    update: isOwner,
  },
  // The WhatsApp number is in every page's header and footer, built ahead of time.
  hooks: { afterChange: [revalidateSharedGlobal('settings'), watchTransferDetails] },
  fields: [
    {
      name: 'instituteName',
      type: 'text',
      required: true,
      localized: true,
      defaultValue: 'Moubine Institut',
      label: t('settings.fields.instituteName'),
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      label: t('settings.fields.logo'),
    },
    {
      name: 'whatsappNumber',
      type: 'text',
      label: t('settings.fields.whatsappNumber'),
      validate: validatePhone,
      admin: { description: t('settings.descriptions.whatsappNumber') },
    },
    {
      name: 'whatsappHours',
      type: 'text',
      localized: true,
      label: t('settings.fields.whatsappHours'),
      admin: { description: t('settings.descriptions.whatsappHours') },
    },
    {
      name: 'replyTime',
      type: 'text',
      localized: true,
      label: t('settings.fields.replyTime'),
      admin: { description: t('settings.descriptions.replyTime') },
    },
    {
      name: 'social',
      type: 'group',
      label: t('settings.fields.social'),
      fields: SOCIAL.map((name) => ({
        name,
        type: 'text' as const,
        label: t(`settings.fields.${name}` satisfies AdminKey),
        validate: validateHttpsUrl,
      })),
    },
    {
      name: 'booking',
      type: 'group',
      label: t('settings.fields.booking'),
      fields: [
        {
          name: 'bookingMode',
          type: 'select',
          required: true,
          defaultValue: 'whatsapp',
          label: t('settings.fields.bookingMode'),
          options: [
            { value: 'whatsapp', label: t('settings.bookingModes.whatsapp') },
            { value: 'online', label: t('settings.bookingModes.online') },
          ],
          admin: { description: t('settings.descriptions.bookingMode') },
        },
        // Defaults from docs/plans/00-decisions.md, until the client confirms them.
        {
          name: 'sessionMinutes',
          type: 'number',
          required: true,
          defaultValue: 60,
          min: 15,
          max: 180,
          label: t('settings.fields.sessionMinutes'),
        },
        {
          name: 'rescheduleNoticeHours',
          type: 'number',
          required: true,
          defaultValue: 24,
          min: 0,
          max: 168,
          label: t('settings.fields.rescheduleNoticeHours'),
          admin: { description: t('settings.descriptions.rescheduleNoticeHours') },
        },
        integerField({
          name: 'stepMinutes',
          required: true,
          defaultValue: 30,
          min: 5,
          max: 120,
          label: t('settings.fields.stepMinutes'),
          admin: { description: t('settings.descriptions.stepMinutes') },
        }),
        integerField({
          name: 'bufferMinutes',
          required: true,
          defaultValue: 10,
          min: 0,
          max: 60,
          label: t('settings.fields.bufferMinutes'),
          admin: { description: t('settings.descriptions.bufferMinutes') },
        }),
        integerField({
          name: 'minNoticeHours',
          required: true,
          defaultValue: 12,
          min: 0,
          max: 168,
          label: t('settings.fields.minNoticeHours'),
          admin: { description: t('settings.descriptions.minNoticeHours') },
        }),
        integerField({
          name: 'horizonDays',
          required: true,
          defaultValue: 30,
          min: 1,
          max: 90,
          label: t('settings.fields.horizonDays'),
          admin: { description: t('settings.descriptions.horizonDays') },
        }),
        integerField({
          name: 'refundGraceDays',
          required: true,
          defaultValue: 14,
          min: 0,
          max: 90,
          label: t('settings.fields.refundGraceDays'),
          admin: { description: t('settings.descriptions.refundGraceDays') },
        }),
        {
          name: 'trialEnabled',
          type: 'checkbox',
          defaultValue: true,
          label: t('settings.fields.trialEnabled'),
        },
        {
          name: 'trialMinutes',
          type: 'number',
          required: true,
          defaultValue: 30,
          min: 15,
          max: 120,
          label: t('settings.fields.trialMinutes'),
          admin: { condition: (_, siblingData) => Boolean(siblingData?.trialEnabled) },
        },
      ],
    },
    {
      name: 'pricing',
      type: 'group',
      label: t('settings.fields.pricing'),
      fields: [
        {
          name: 'familyDiscountEnabled',
          type: 'checkbox',
          defaultValue: false,
          label: t('settings.fields.familyDiscountEnabled'),
          admin: { description: t('settings.descriptions.familyDiscount') },
        },
        {
          type: 'row',
          fields: [
            integerField({
              name: 'familyDiscountPercent',
              defaultValue: 10,
              min: 1,
              max: 100,
              label: t('settings.fields.familyDiscountPercent'),
            }),
            integerField({
              name: 'familyDiscountFrom',
              defaultValue: 2,
              min: 2,
              max: 10,
              label: t('settings.fields.familyDiscountFrom'),
            }),
          ],
        },
        {
          name: 'couponsEnabled',
          type: 'checkbox',
          defaultValue: false,
          label: t('settings.fields.couponsEnabled'),
          admin: { description: t('settings.descriptions.couponsEnabled') },
        },
      ],
    },
    {
      name: 'bankTransfer',
      type: 'group',
      label: t('settings.fields.bankTransfer'),
      // Read only by logged-in users (their order page), never by anonymous visitors.
      access: { read: isLoggedInField },
      admin: { description: t('settings.descriptions.bankTransfer') },
      fields: [
        { name: 'accountHolder', type: 'text', label: t('settings.fields.accountHolder') },
        { name: 'bankName', type: 'text', label: t('settings.fields.bankName') },
        { name: 'iban', type: 'text', label: t('settings.fields.iban') },
        { name: 'bic', type: 'text', label: t('settings.fields.bic') },
        {
          name: 'transferNote',
          type: 'textarea',
          localized: true,
          label: t('settings.fields.transferNote'),
        },
      ],
    },
  ],
}
