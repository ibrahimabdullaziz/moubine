'use client'

import { useActionState, type ReactNode } from 'react'

import {
  forgotPassword,
  logIn,
  register,
  resetPassword,
  verifyEmail,
  type AuthState,
} from '@/app/(site)/[locale]/account/actions'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, FieldError, Input } from '@/components/ui/Field'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/components/ui/Link'
import { PhoneInput } from '@/components/ui/PhoneInput'

const IDLE: AuthState = { status: 'idle' }

type Errors = Record<string, string>

/** The confirmation shown in place of a form once it went through. */
function Done({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div
      role="status"
      className="flex max-w-[34rem] flex-col items-start gap-4 rounded-card bg-mint p-8"
    >
      <h2 className="flex items-center gap-3 font-display text-2xl leading-[1.3] font-medium">
        <Icon name="check" size={24} className="text-success" />
        {title}
      </h2>
      <p>{text}</p>
      {children}
    </div>
  )
}

function Problem({ id, text }: { id: string; text?: string }) {
  if (!text) return null
  return (
    <div role="alert">
      <FieldError id={id}>{text}</FieldError>
    </div>
  )
}

/** The hidden language field: a server action cannot ask next-intl for it. */
const LocaleField = ({ locale }: { locale: string }) => (
  <input type="hidden" name="locale" value={locale} />
)

export type LoginTexts = {
  email: string
  password: string
  submit: string
  forgot: string
  noAccount: string
  register: string
  errors: Errors
}

export function LoginForm({ texts, locale }: { texts: LoginTexts; locale: string }) {
  const [state, action, pending] = useActionState(logIn, IDLE)
  return (
    <form action={action} className="flex max-w-[34rem] flex-col gap-5">
      <Problem id="login-problem" text={state.problem && texts.errors[state.problem]} />
      <Field id="login-email" label={texts.email}>
        <Input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          defaultValue={state.values?.email}
        />
      </Field>
      <Field id="login-password" label={texts.password}>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <LocaleField locale={locale} />
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
        <Button type="submit" loading={pending}>
          {texts.submit}
        </Button>
        <Link href="/account/forgot">{texts.forgot}</Link>
      </div>
      <p className="text-muted">
        {texts.noAccount}{' '}
        <Link href="/account/register" variant="inline">
          {texts.register}
        </Link>
      </p>
    </form>
  )
}

export type RegisterTexts = {
  name: string
  email: string
  password: string
  passwordHint: string
  whatsapp: string
  whatsappHint: string
  countryLabel: string
  adult: string
  consent: string
  marketing: string
  honeypot: string
  submit: string
  haveAccount: string
  login: string
  errors: Errors
  done: { title: string; text: string }
}

export function RegisterForm({ texts, locale }: { texts: RegisterTexts; locale: string }) {
  const [state, action, pending] = useActionState(register, IDLE)
  if (state.status === 'done') return <Done {...texts.done} />

  const { fields = {}, values } = state
  const error = (name: string) =>
    fields[name] ? (texts.errors[fields[name]!] ?? texts.errors[name]) : undefined

  return (
    <form action={action} noValidate className="flex max-w-[34rem] flex-col gap-5">
      <Problem id="register-problem" text={state.problem && texts.errors[state.problem]} />
      <Field id="register-name" label={texts.name} error={error('name')}>
        <Input
          name="name"
          autoComplete="name"
          required
          maxLength={120}
          defaultValue={values?.name}
        />
      </Field>
      <Field id="register-email" label={texts.email} error={error('email')}>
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
        id="register-password"
        label={texts.password}
        hint={texts.passwordHint}
        error={error('password')}
      >
        <Input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
        />
      </Field>
      <PhoneInput
        id="register-whatsapp"
        name="whatsapp"
        label={texts.whatsapp}
        countryLabel={texts.countryLabel}
        hint={texts.whatsappHint}
        error={error('whatsapp')}
        locale={locale}
        defaultValue={values?.whatsapp}
        required
      />
      <div className="flex flex-col gap-1">
        <Checkbox
          id="register-adult"
          name="adult"
          label={texts.adult}
          error={error('adult')}
          required
        />
        <Checkbox
          id="register-consent"
          name="consent"
          label={texts.consent}
          error={error('consent')}
          required
        />
        <Checkbox id="register-marketing" name="marketing" label={texts.marketing} />
      </div>
      <LocaleField locale={locale} />
      <div aria-hidden className="sr-only">
        <label>
          {texts.honeypot}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div>
        <Button type="submit" loading={pending}>
          {texts.submit}
        </Button>
      </div>
      <p className="text-muted">
        {texts.haveAccount}{' '}
        <Link href="/account/login" variant="inline">
          {texts.login}
        </Link>
      </p>
    </form>
  )
}

export type ForgotTexts = {
  email: string
  submit: string
  back: string
  done: { title: string; text: string }
  errors: Errors
}

export function ForgotForm({ texts }: { texts: ForgotTexts }) {
  const [state, action, pending] = useActionState(forgotPassword, IDLE)
  if (state.status === 'done') {
    return (
      <Done {...texts.done}>
        <Link href="/account/login">{texts.back}</Link>
      </Done>
    )
  }
  return (
    <form action={action} noValidate className="flex max-w-[34rem] flex-col gap-5">
      <Problem id="forgot-problem" text={state.problem && texts.errors[state.problem]} />
      <Field
        id="forgot-email"
        label={texts.email}
        error={state.fields?.email && texts.errors[state.fields.email]}
      >
        <Input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          defaultValue={state.values?.email}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
        <Button type="submit" loading={pending}>
          {texts.submit}
        </Button>
        <Link href="/account/login">{texts.back}</Link>
      </div>
    </form>
  )
}

export type ResetTexts = {
  password: string
  hint: string
  submit: string
  bad: { title: string; text: string; action: string }
  done: { title: string; text: string }
  login: string
  errors: Errors
}

export function ResetForm({ texts, token }: { texts: ResetTexts; token: string }) {
  const [state, action, pending] = useActionState(resetPassword, IDLE)
  if (state.status === 'done') {
    return (
      <Done {...texts.done}>
        <Link href="/account/login">{texts.login}</Link>
      </Done>
    )
  }
  if (state.problem === 'bad') {
    return (
      <Done {...texts.bad}>
        <Link href="/account/forgot">{texts.bad.action}</Link>
      </Done>
    )
  }
  return (
    <form action={action} noValidate className="flex max-w-[34rem] flex-col gap-5">
      <Problem id="reset-problem" text={state.problem && texts.errors[state.problem]} />
      <input type="hidden" name="token" value={token} />
      <Field
        id="reset-password"
        label={texts.password}
        hint={texts.hint}
        error={state.fields?.password && texts.errors[state.fields.password]}
      >
        <Input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
        />
      </Field>
      <div>
        <Button type="submit" loading={pending}>
          {texts.submit}
        </Button>
      </div>
    </form>
  )
}

export type VerifyTexts = {
  button: string
  ok: { title: string; text: string }
  bad: { title: string; text: string; action: string }
  login: string
}

/** Opening the e-mail link only shows the button; the address is confirmed when it is pressed. */
export function VerifyForm({ texts, token }: { texts: VerifyTexts; token: string }) {
  const [state, action, pending] = useActionState(verifyEmail, IDLE)
  if (state.status === 'done') {
    return (
      <Done {...texts.ok}>
        <Link href="/account/login">{texts.login}</Link>
      </Done>
    )
  }
  if (state.problem === 'bad') {
    return (
      <Done {...texts.bad}>
        <Link href="/account/login">{texts.bad.action}</Link>
      </Done>
    )
  }
  return (
    <form action={action} className="flex flex-col items-start gap-4">
      <input type="hidden" name="token" value={token} />
      <Button type="submit" loading={pending}>
        {texts.button}
      </Button>
    </form>
  )
}
