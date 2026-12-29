'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useActionState } from 'react'

import { Button } from '@/components/ui/Button'
import { Field, FieldError, Input, Textarea } from '@/components/ui/Field'
import { Icon } from '@/components/ui/Icon'

import { sendContactMessage, type ContactState } from '@/app/(site)/[locale]/contact/actions'

import { Turnstile } from './Turnstile'

const IDLE: ContactState = { status: 'idle' }

/**
 * The form for visitors who do not want WhatsApp: name, e-mail, message, nothing else. It works
 * without JavaScript (a plain POST to the server action). A mistake is shown under its field
 * with how to fix it, and what was typed stays. The hidden `website` field is for bots only.
 */
export function ContactForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const t = useTranslations('Contact.form')
  const locale = useLocale()
  const [state, action, pending] = useActionState(sendContactMessage, IDLE)

  if (state.status === 'success') {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-card bg-mint p-8">
        <h3 className="flex items-center gap-3 font-display text-2xl leading-[1.3] font-medium">
          <Icon name="check" size={24} className="text-success" />
          {t('success.title')}
        </h3>
        <p>{t('success.text')}</p>
      </div>
    )
  }

  const { fields = {}, values, problem } = state

  return (
    <form action={action} noValidate className="flex max-w-[34rem] flex-col gap-5">
      {problem && (
        <div role="alert">
          <FieldError id="contact-problem">{t(`errors.${problem}`)}</FieldError>
        </div>
      )}
      <Field id="contact-name" label={t('name')} error={fields.name && t('errors.name')}>
        <Input
          name="name"
          autoComplete="name"
          required
          maxLength={120}
          defaultValue={values?.name}
        />
      </Field>
      <Field id="contact-email" label={t('email')} error={fields.email && t('errors.email')}>
        <Input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          defaultValue={values?.email}
        />
      </Field>
      <Field
        id="contact-message"
        label={t('message')}
        error={fields.message && t('errors.message')}
      >
        {/* Typed as an <input> by Field, but a textarea works the same way. */}
        <Textarea
          name="message"
          rows={6}
          required
          maxLength={3000}
          defaultValue={values?.message}
        />
      </Field>
      <input type="hidden" name="locale" value={locale} />
      <div aria-hidden className="sr-only">
        <label>
          {t('honeypot')}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {turnstileSiteKey && (
        <Turnstile siteKey={turnstileSiteKey} resetKey={`${state.status}${problem ?? ''}`} />
      )}
      <div>
        <Button type="submit" loading={pending}>
          {pending ? t('sending') : t('submit')}
        </Button>
      </div>
    </form>
  )
}
