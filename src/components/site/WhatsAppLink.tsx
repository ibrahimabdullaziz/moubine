import type { ReactNode } from 'react'

import {
  buttonClasses,
  type ButtonSize,
  type ButtonTone,
  type ButtonVariant,
} from '@/components/ui/Button'
import { cn } from '@/components/ui/cn'
import { Icon } from '@/components/ui/Icon'
import { getPublicSettings } from '@/data/settings'
import { buildWhatsAppUrl } from '@/domain/messages/whatsapp'

import type { TrackProps } from './track'

/**
 * The only component that links to WhatsApp. It opens a chat with the message typed in; the
 * visitor still presses send, so its label never promises more ("Écrire sur WhatsApp", not
 * "Envoyer"). A plain link with an SVG icon: no widget, no script.
 *
 * By default it writes to the institute's number from the admin panel. `to` writes to someone
 * else (the teacher calling a student). `message` is already in the visitor's language, with
 * `{placeholders}` filled from `data`.
 *
 * Looks: outlined by default, as WhatsApp is never the main action of a public page; `primary`
 * where it is (the session card, the confirmation step). `iconOnly` for the mobile header.
 */
export async function WhatsAppLink({
  to,
  message,
  data,
  variant = 'secondary',
  tone = 'light',
  size = 'md',
  block,
  icon = 'chat',
  iconOnly = false,
  label,
  tracking,
  className,
  children,
}: {
  to?: string | null
  message?: string
  data?: Record<string, string | number>
  variant?: Exclude<ButtonVariant, 'danger'>
  tone?: ButtonTone
  size?: ButtonSize
  block?: boolean
  icon?: 'chat' | 'phone' | null
  iconOnly?: boolean
  /** Accessible name when `iconOnly`, e.g. "Écrire sur WhatsApp". */
  label?: string
  /** Click event for the statistics: `track('whatsapp', { location: 'hero' })`. */
  tracking?: TrackProps
  className?: string
  children?: ReactNode
}) {
  const phone = to === undefined ? (await getPublicSettings()).whatsappNumber : to
  const href = buildWhatsAppUrl(phone, message, data)

  if (iconOnly) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        {...tracking}
        aria-label={label}
        className={cn(
          'flex size-12 items-center justify-center rounded-full',
          tone === 'dark' ? 'text-gold' : 'text-gold-dark',
          className,
        )}
      >
        <Icon name={icon ?? 'chat'} size={27} />
      </a>
    )
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      {...tracking}
      className={cn(buttonClasses({ variant, tone, size, block }), className)}
    >
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </a>
  )
}
