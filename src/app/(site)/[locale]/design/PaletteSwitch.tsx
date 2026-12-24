'use client'

import { useState, type ReactNode } from 'react'

/**
 * TEMPORARY (see src/design/calmProposal.ts): switches /design between the current greens and the
 * calmer proposal, so the client can compare them. Children read the choice from `data-palette`.
 */
export function PaletteSwitch({
  labels,
  children,
}: {
  labels: { group: string; current: string; calm: string }
  children: ReactNode
}) {
  const [palette, setPalette] = useState<'current' | 'calm'>('current')

  return (
    <div data-palette={palette} className="group/palette">
      <div
        role="group"
        aria-label={labels.group}
        className="flex justify-center gap-2 bg-paper px-page py-3"
      >
        {(['current', 'calm'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={palette === option}
            onClick={() => setPalette(option)}
            className="min-h-11 rounded-pill border border-green px-5 font-medium aria-pressed:bg-green aria-pressed:text-paper"
          >
            {labels[option]}
          </button>
        ))}
      </div>
      {children}
    </div>
  )
}
