import { cn } from '@/components/ui/cn'

/**
 * Where the visitor is in the booking steps, in the header (Booking and Confirm screens).
 * From 640px: every step with a dot, filled when done, gold for the current one. On smaller
 * screens: only "Étape 2 sur 3", which fits next to the logo.
 */
export function Stepper({
  steps,
  current,
  label,
  progress,
  className,
}: {
  steps: string[]
  /** Index of the current step, from 0. */
  current: number
  /** Name of the list for screen readers, e.g. "Étapes de la réservation". */
  label: string
  /** "Étape 2 sur 3", already translated. */
  progress: string
  className?: string
}) {
  return (
    <div className={className}>
      <ol
        aria-label={label}
        className="hidden flex-wrap justify-end gap-x-[clamp(10px,2vw,28px)] gap-y-1 text-base sm:flex"
      >
        {steps.map((step, index) => (
          <li
            key={step}
            aria-current={index === current ? 'step' : undefined}
            className={cn(
              'flex items-center gap-[7px]',
              index <= current ? 'text-green' : 'text-muted',
              index === current && 'font-medium',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'size-3.5 rounded-full border-2',
                index < current && 'border-green bg-green',
                index === current && 'border-green bg-gold',
                index > current && 'border-field',
              )}
            />
            {step}
          </li>
        ))}
      </ol>
      <p className="text-base sm:hidden">{progress}</p>
    </div>
  )
}
