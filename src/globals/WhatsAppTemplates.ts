import type { GlobalConfig } from 'payload'

import { hasRole, isStaff } from '@/access'
import { t } from '@/i18n/admin'

/** One template per message in docs/plans/24-notifications.md. Plan 24 writes the texts. */
export const WHATSAPP_TEMPLATES = [
  'trialBooking',
  'paymentConfirmed',
  'reminder',
  'callingNow',
  'rescheduled',
  'cancelled',
  'sessionNotes',
  'lowCredit',
  'groupSeat',
] as const

export type WhatsAppTemplate = (typeof WHATSAPP_TEMPLATES)[number]

export const WhatsAppTemplates: GlobalConfig = {
  slug: 'whatsapp-templates',
  label: t('whatsappTemplates.label'),
  admin: {
    group: t('groups.settings'),
    description: t('whatsappTemplates.description'),
  },
  access: {
    // Teachers send "calling now" and lesson notes from /prof.
    read: ({ req }) => hasRole(req.user, 'owner', 'staff', 'teacher'),
    update: isStaff,
  },
  fields: WHATSAPP_TEMPLATES.map((name) => ({
    name,
    type: 'textarea' as const,
    localized: true,
    label: t(`whatsappTemplates.templates.${name}`),
  })),
}
