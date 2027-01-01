'use client'

import { useActionState, useCallback, useEffect, useMemo, useState } from 'react'

import { bookTrial, type BookingState } from '@/app/(site)/[locale]/book/actions'
import { SlotPicker, type SlotPickerLabels } from '@/components/booking/SlotPicker'
import type { TimeZoneOption } from '@/components/booking/TimezoneSelect'
import { Turnstile } from '@/components/site/contact/Turnstile'
import { ErrorState } from '@/components/site/States'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, FieldError, Input } from '@/components/ui/Field'
import { Icon } from '@/components/ui/Icon'
import { PhoneInput } from '@/components/ui/PhoneInput'
import { formatDateTime } from '@/i18n/format'
import type { Locale } from '@/i18n/locales'

export type TrialTexts = SlotPickerLabels & {
  slotsTitle: string
  trialLength: string
  slotsError: string
  retry: string
  none: string
  requestTime: string
  form: {
    title: string
    name: string
    whatsapp: string
    whatsappHint: string
    countryLabel: string
    consent: string
    chosen: string
    pickFirst: string
    submit: string
    honeypot: string
  }
  errors: Record<string, string>
}

type Loaded = { startsAt: string; teacher: string }
const IDLE: BookingState = { status: 'idle' }
const DAY = 24 * 60 * 60 * 1000
/** Two weeks are enough to choose a trial lesson; more is a wall of days. */
const SHOWN_DAYS = 14

/** Today and the days after it as local dates (YYYY-MM-DD) in a time zone. */
function localDays(now: number, count: number, timeZone: string): string[] {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return Array.from({ length: count }, (_, index) => format.format(now + index * DAY))
}

/**
 * The trial-lesson booking (plan 19): the free times of the course, then name, WhatsApp number
 * and the agreement, then one button. The times are fetched on the screen because they change
 * every minute; everything the server trusts is checked again when the form is sent. The number
 * `requestKey` is made once by the page, so pressing the button twice books once.
 */
export function TrialBooking({
  texts,
  locale,
  course,
  horizonDays,
  timeZones,
  requestKey,
  turnstileSiteKey,
  requestHref,
}: {
  texts: TrialTexts
  locale: Locale
  course: string
  horizonDays: number
  timeZones: TimeZoneOption[]
  requestKey: string
  turnstileSiteKey?: string
  /** A WhatsApp link asking for a time, for when no time suits or none loads. */
  requestHref: string
}) {
  const [state, action, pending] = useActionState(bookTrial, IDLE)
  const [timeZone, setTimeZone] = useState('Europe/Paris')
  const [slots, setSlots] = useState<Loaded[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [now, setNow] = useState<number | null>(null)
  const [slot, setSlot] = useState<string | null>(state.values?.slot || null)

  useEffect(() => {
    const controller = new AbortController()
    const started = Date.now()
    // State is set from the callbacks: the effect itself only starts the request.
    const query = new URLSearchParams({
      course,
      locale,
      trial: '1',
      from: new Date(started).toISOString(),
      to: new Date(started + Math.min(horizonDays, SHOWN_DAYS) * DAY).toISOString(),
    })
    fetch(`/api/slots?${query}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('slots'))))
      .then((body: { slots: Loaded[] }) => {
        setNow(started)
        setFailed(false)
        setSlots(body.slots)
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') setFailed(true)
      })
    return () => controller.abort()
  }, [course, locale, horizonDays, attempt])

  const days = useMemo(
    () => (now === null ? [] : localDays(now, Math.min(horizonDays, SHOWN_DAYS), timeZone)),
    [now, horizonDays, timeZone],
  )
  const times = useMemo(() => (slots ?? []).map((item) => item.startsAt), [slots])
  const teacher = slots?.find((item) => item.startsAt === slot)?.teacher ?? ''
  const retry = useCallback(() => {
    setFailed(false)
    setSlots(null)
    setAttempt((count) => count + 1)
  }, [])

  const { fields = {}, values } = state
  const errorText = (key?: string) =>
    key ? (texts.errors[key] ?? texts.errors.generic) : undefined
  const taken = fields.slot === 'slot_taken' || fields.slot === 'slot_gone'

  // A time someone else took disappears from the list the next time it loads.
  useEffect(() => {
    if (taken) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to the server's answer
      setSlot(null)
      setAttempt((count) => count + 1)
    }
  }, [taken, state])

  return (
    <form action={action} noValidate className="flex max-w-[44rem] flex-col gap-10">
      <section aria-labelledby="book-slots" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2
            id="book-slots"
            className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]"
          >
            {texts.slotsTitle}
          </h2>
          <p className="text-muted">{texts.trialLength}</p>
        </div>
        {failed ? (
          <ErrorState
            title={texts.slotsTitle}
            text={texts.slotsError}
            action={
              <div className="flex flex-wrap gap-4">
                <Button type="button" onClick={retry}>
                  {texts.retry}
                </Button>
                <a
                  href={requestHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {texts.requestTime}
                </a>
              </div>
            }
          />
        ) : (
          <>
            <SlotPicker
              name="slot"
              slots={times}
              days={days}
              locale={locale}
              defaultTimeZone={timeZone}
              timeZones={timeZones}
              labels={texts}
              value={slot}
              onChange={setSlot}
              onTimeZoneChange={setTimeZone}
              loading={slots === null}
            />
            {slots !== null && slots.length === 0 && (
              <p>
                {texts.none}{' '}
                <a
                  href={requestHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {texts.requestTime}
                </a>
              </p>
            )}
          </>
        )}
        <input type="hidden" name="teacher" value={teacher} />
        <input type="hidden" name="timeZone" value={timeZone} />
        {fields.slot && (
          <div role="alert">
            <FieldError id="book-slot-error">{errorText(fields.slot)}</FieldError>
          </div>
        )}
      </section>

      <section aria-labelledby="book-details" className="flex flex-col gap-5">
        <h2
          id="book-details"
          className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]"
        >
          {texts.form.title}
        </h2>
        {state.problem && (
          <div role="alert">
            <FieldError id="book-problem">{errorText(state.problem)}</FieldError>
          </div>
        )}
        <div
          aria-live="polite"
          className="flex items-start gap-4 rounded-card bg-green p-6 text-paper"
        >
          <Icon name="clock" size={24} className="mt-1 flex-none text-gold" />
          <div className="flex flex-col gap-1">
            <p className="text-xl font-medium">
              {slot ? formatDateTime(slot, locale, timeZone) : texts.form.pickFirst}
            </p>
            {slot && <p className="text-paper/80">{texts.form.chosen}</p>}
          </div>
        </div>
        <Field id="book-name" label={texts.form.name} error={errorText(fields.name)}>
          <Input
            name="name"
            autoComplete="name"
            required
            maxLength={120}
            defaultValue={values?.name}
          />
        </Field>
        <PhoneInput
          id="book-whatsapp"
          name="whatsapp"
          label={texts.form.whatsapp}
          countryLabel={texts.form.countryLabel}
          hint={texts.form.whatsappHint}
          error={errorText(fields.whatsapp)}
          locale={locale}
          defaultValue={values?.whatsapp}
          required
        />
        <Checkbox
          id="book-consent"
          name="consent"
          label={texts.form.consent}
          error={errorText(fields.consent)}
          required
        />
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="course" value={course} />
        <input type="hidden" name="requestKey" value={requestKey} />
        <div aria-hidden className="sr-only">
          <label>
            {texts.form.honeypot}
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        {fields.course && (
          <div role="alert">
            <FieldError id="book-course-error">{errorText(fields.course)}</FieldError>
          </div>
        )}
        {turnstileSiteKey && (
          <Turnstile siteKey={turnstileSiteKey} resetKey={String(state.problem ?? '')} />
        )}
        <div>
          <Button type="submit" loading={pending}>
            {texts.form.submit}
          </Button>
        </div>
      </section>
    </form>
  )
}
