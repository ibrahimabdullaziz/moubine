'use client'

import { useTranslations } from 'next-intl'
import { useActionState } from 'react'

import type { TokenState } from '@/app/(site)/[locale]/newsletter/actions'
import { Button } from '@/components/ui/Button'
import { FieldError } from '@/components/ui/Field'
import { Icon } from '@/components/ui/Icon'

type Action = (previous: TokenState, formData: FormData) => Promise<TokenState>

/**
 * The button on the confirmation and unsubscribe pages. Opening the e-mail's link only shows
 * this button: the change happens when it is pressed, so a mail scanner that opens every link
 * cannot confirm or cancel anyone.
 */
export function TokenForm({
  action,
  token,
  button,
  done,
}: {
  action: Action
  token: string
  button: string
  done: { title: string; text: string }
}) {
  const t = useTranslations('Newsletter')
  const [state, run, pending] = useActionState(action, { status: 'idle' } as TokenState)

  if (state.status === 'done') {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-card bg-mint p-6">
        <h2 className="flex items-center gap-3 font-display text-2xl leading-[1.3] font-medium">
          <Icon name="check" size={24} className="text-success" />
          {done.title}
        </h2>
        <p>{done.text}</p>
      </div>
    )
  }

  return (
    <form action={run} className="flex flex-col items-start gap-4">
      <input type="hidden" name="token" value={token} />
      {state.status === 'error' && (
        <div role="alert">
          <FieldError id="token-error">{t('error')}</FieldError>
        </div>
      )}
      <Button type="submit" loading={pending}>
        {button}
      </Button>
    </form>
  )
}
