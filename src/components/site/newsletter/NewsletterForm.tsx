'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useActionState } from 'react'

import { subscribeNewsletter, type SubscribeState } from '@/app/(site)/[locale]/newsletter/actions'
import { Turnstile } from '@/components/site/contact/Turnstile'
import { Button } from '@/components/ui/Button'
import { Field, FieldError, Input } from '@/components/ui/Field'
import { Icon } from '@/components/ui/Icon'

const IDLE: SubscribeState = { status: 'idle' }

/**
 * The newsletter sign-up: an e-mail address and a consent box that is never ticked for you. It
 * only sends a confirmation e-mail; the address joins the list when its owner clicks the link in
 * it. Works without JavaScript. `idPrefix` keeps the ids unique when two forms share a page.
 */
export function NewsletterForm({
  turnstileSiteKey,
  idPrefix = 'newsletter',
}: {
  turnstileSiteKey?: string
  idPrefix?: string
}) {
  const t = useTranslations('Newsletter')
  const locale = useLocale()
  const [state, action, pending] = useActionState(subscribeNewsletter, IDLE)

  if (state.status === 'success') {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-card bg-mint p-6">
        <h3 className="flex items-center gap-3 font-display text-2xl leading-[1.3] font-medium">
          <Icon name="check" size={24} className="text-success" />
          {t('success.title')}
        </h3>
        <p>{t('success.text')}</p>
      </div>
    )
  }

  const { fields = {}, problem, values } = state

  return (
    <form action={action} noValidate className="flex max-w-[34rem] flex-col gap-4">
      {problem && (
        <div role="alert">
          <FieldError id={`${idPrefix}-problem`}>{t(`errors.${problem}`)}</FieldError>
        </div>
      )}
      <Field id={`${idPrefix}-email`} label={t('email')} error={fields.email && t('errors.email')}>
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
      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-3 text-base" htmlFor={`${idPrefix}-consent`}>
          <input
            id={`${idPrefix}-consent`}
            name="consent"
            type="checkbox"
            aria-invalid={fields.consent ? true : undefined}
            aria-describedby={fields.consent ? `${idPrefix}-consent-error` : undefined}
            className="mt-1 size-5 shrink-0 accent-green"
          />
          <span>{t('consent')}</span>
        </label>
        {fields.consent && (
          <FieldError id={`${idPrefix}-consent-error`}>{t('errors.consent')}</FieldError>
        )}
      </div>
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
