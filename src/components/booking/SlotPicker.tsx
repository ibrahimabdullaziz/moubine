'use client'

import { useMemo, useState, type ReactNode } from 'react'

import { cn } from '@/components/ui/cn'
import { Skeleton } from '@/components/ui/Skeleton'
import { groupSlotsByDay } from '@/domain/booking/slotDays'
import { capitalize, formatTime } from '@/i18n/format'
import { INTL_TAGS, type Locale } from '@/i18n/locales'

import { TimezoneSelect, type TimeZoneOption } from './TimezoneSelect'

export type SlotPickerLabels = {
  /** "Heures affichées pour". */
  timeZone: string
  /** "Jour", for screen readers. */
  day: string
  morning: string
  afternoon: string
  /** "Aucun horaire libre ce jour-là. Choisissez un autre jour." */
  noSlots: string
  /** "Complet", read after a day with no free slot. */
  full: string
}

/**
 * Choose a time (Booking screen): the days in a row, then the free times of the chosen day,
 * split into morning and afternoon, with the time zone always visible above them.
 *
 * Real radio inputs: Tab reaches the days then the times, the arrow keys move inside each group,
 * and the chosen instant goes in a hidden input named `name` (UTC, ISO 8601). Days and times are
 * computed in the visitor's zone, so a slot at 23:30 UTC sits on the next day in Paris.
 * `slots` are only free ones; the server checks again when booking.
 */
export function SlotPicker({
  name,
  slots,
  days,
  locale,
  defaultTimeZone,
  timeZones,
  labels,
  value,
  onChange,
  onTimeZoneChange,
  loading = false,
  error,
}: {
  name: string
  /** Free start times, UTC ISO strings. */
  slots: string[]
  /** Local dates to show (YYYY-MM-DD), in order. Days without a slot appear as full. */
  days: string[]
  locale: Locale
  defaultTimeZone: string
  timeZones: TimeZoneOption[]
  labels: SlotPickerLabels
  value?: string | null
  onChange?: (slot: string) => void
  onTimeZoneChange?: (timeZone: string) => void
  /** Times are loading: the days stay, the times show their final size empty. */
  loading?: boolean
  /** Loading failed: an `ErrorState` in place of the times. */
  error?: ReactNode
}) {
  const [timeZone, setTimeZone] = useState(defaultTimeZone)
  const [chosenZone, setChosenZone] = useState(false)
  const [ownValue, setOwnValue] = useState<string | null>(null)
  const selected = value === undefined ? ownValue : value

  const groups = useMemo(() => groupSlotsByDay(slots, days, timeZone), [slots, days, timeZone])
  const firstOpen = groups.find((day) => day.morning.length + day.afternoon.length > 0)?.date
  const [dayChoice, setDayChoice] = useState<string | null>(null)
  const selectedDate =
    (dayChoice && groups.some((day) => day.date === dayChoice) ? dayChoice : null) ??
    groups.find(
      (day) => day.morning.includes(selected ?? '') || day.afternoon.includes(selected ?? ''),
    )?.date ??
    firstOpen ??
    groups[0]?.date
  const day = groups.find((group) => group.date === selectedDate)

  const dayFormat = useMemo(() => {
    const tag = INTL_TAGS[locale]
    // The date is a calendar day, not an instant: format its noon in UTC so no zone shifts it.
    return {
      weekday: new Intl.DateTimeFormat(tag, { weekday: 'long', timeZone: 'UTC' }),
      date: new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', timeZone: 'UTC' }),
    }
  }, [locale])

  function choose(slot: string) {
    setOwnValue(slot)
    onChange?.(slot)
  }

  function changeZone(next: string, byVisitor: boolean) {
    setTimeZone(next)
    if (byVisitor) setChosenZone(true)
    onTimeZoneChange?.(next)
  }

  return (
    <div className="flex flex-col gap-8">
      <TimezoneSelect
        value={timeZone}
        chosen={chosenZone}
        options={timeZones}
        label={labels.timeZone}
        onChange={(next) => changeZone(next, true)}
      />

      <fieldset className="min-w-0">
        <legend className="sr-only">{labels.day}</legend>
        <div className="relative -mx-page flex snap-x gap-2.5 overflow-x-auto px-page pb-1 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fit,minmax(88px,1fr))] sm:px-0">
          {groups.map((group) => {
            const noon = new Date(`${group.date}T12:00:00Z`)
            const full = group.morning.length + group.afternoon.length === 0
            return (
              <label
                key={group.date}
                className={cn(
                  'relative flex min-h-[92px] min-w-[88px] flex-none snap-start flex-col items-center justify-center gap-0.5 rounded-[22px] p-2 text-center',
                  'transition-transform duration-(--dur-1) ease-soft',
                  'has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-green',
                  full
                    ? 'cursor-not-allowed bg-day-off text-day-off-text'
                    : 'cursor-pointer bg-mint text-green hover:bg-line-on-mint active:scale-[0.98] has-checked:bg-green has-checked:text-paper',
                )}
              >
                <input
                  type="radio"
                  name={`${name}-day`}
                  value={group.date}
                  checked={group.date === selectedDate}
                  disabled={full}
                  onChange={() => setDayChoice(group.date)}
                  className="sr-only"
                />
                <span className="text-base">
                  {capitalize(dayFormat.weekday.format(noon), locale)}
                </span>
                <span className="font-display text-[21px] leading-[1.4] font-medium">
                  {dayFormat.date.format(noon)}
                </span>
                {full && <span className="sr-only">{labels.full}</span>}
              </label>
            )
          })}
        </div>
      </fieldset>

      <div aria-busy={loading || undefined} aria-live="polite" className="flex flex-col gap-8">
        {error ? (
          error
        ) : loading ? (
          <div className="flex flex-wrap gap-2.5">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} shape="pill" className="h-[54px] w-26" />
            ))}
          </div>
        ) : !day || day.morning.length + day.afternoon.length === 0 ? (
          <p className="text-muted">{labels.noSlots}</p>
        ) : (
          (
            [
              ['morning', day.morning],
              ['afternoon', day.afternoon],
            ] as const
          )
            .filter(([, times]) => times.length > 0)
            .map(([period, times]) => (
              <fieldset key={period} className="flex min-w-0 flex-col gap-3.5">
                <legend className="mb-3.5 font-medium">{labels[period]}</legend>
                <div className="flex flex-wrap gap-2.5">
                  {times.map((slot) => (
                    <label
                      key={slot}
                      className={cn(
                        'relative flex min-h-[54px] min-w-26 cursor-pointer items-center justify-center rounded-pill border-[1.5px] px-[22px] text-[19px] font-medium',
                        'transition-transform duration-(--dur-1) ease-soft active:scale-[0.98]',
                        'has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-green',
                        'border-field bg-white hover:border-green has-checked:border-green has-checked:bg-gold',
                      )}
                    >
                      <input
                        type="radio"
                        name={`${name}-slot`}
                        value={slot}
                        checked={slot === selected}
                        onChange={() => choose(slot)}
                        className="sr-only"
                      />
                      <bdi>{formatTime(slot, locale, timeZone)}</bdi>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))
        )}
      </div>

      <input type="hidden" name={name} value={selected ?? ''} />
    </div>
  )
}
