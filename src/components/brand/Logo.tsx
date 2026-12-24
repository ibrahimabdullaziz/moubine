import { LOGO_PATHS as P } from './logoPaths'

/**
 * The Moubine Institut logo, always drawn as SVG: written as text, a fallback font would break
 * the vowel marks of مُبِين. Colours come from the tokens through Tailwind `fill-*` classes.
 *
 * - `latin`: mark + MOUBINE INSTITUT, for the French and English header.
 * - `arabic`: mark + مُبِين, for the Arabic header.
 * - `full`: مُبِين above MOUBINE INSTITUT, for the footer, print and the OG image.
 * - `mark`: the arch alone, for small spaces.
 *
 * `tone` is the background it sits on. The horizontal logos must be at least 40px tall; below
 * that, use `mark`. Size it with a height class: `<Logo variant="latin" className="h-12" />`.
 * Pass `label` when the logo stands alone; leave it out when the surrounding link already says
 * "Moubine Institut", so screen readers do not hear it twice.
 */
export type LogoVariant = 'latin' | 'arabic' | 'full' | 'mark'
export type LogoTone = 'light' | 'dark' | 'gold'

const MARK = {
  light: { arch: 'fill-green', book: 'fill-paper', damma: 'fill-gold' },
  dark: { arch: 'fill-paper', book: 'fill-green', damma: 'fill-logo-damma-on-paper' },
  gold: { arch: 'fill-green', book: 'fill-paper', damma: 'fill-gold' },
} as const

/** Letters and their vowel marks (the kasra and damma of مُبِين, and the word INSTITUT). */
const WORDS = {
  light: { letters: 'fill-green', vowels: 'fill-gold-dark' },
  dark: { letters: 'fill-paper', vowels: 'fill-gold' },
  gold: { letters: 'fill-green', vowels: 'fill-logo-vowel-on-gold' },
} as const

const VIEWBOX = {
  latin: [548, 134],
  arabic: [258, 134],
  full: [1200, 1290],
  mark: [104, 134],
} as const

function Mark({ tone }: { tone: LogoTone }) {
  const fill = MARK[tone]
  return (
    <g>
      <path d={P.arch} className={fill.arch} />
      <path d={P.book} className={fill.book} />
      <path transform="translate(-114.28 182) scale(0.142)" d={P.damma} className={fill.damma} />
    </g>
  )
}

function ArabicName({ tone, transform }: { tone: LogoTone; transform: string }) {
  const fill = WORDS[tone]
  return (
    <g transform={transform}>
      <path d={P.name} className={fill.letters} />
      <path d={P.kasra} className={fill.vowels} />
      <path transform="translate(-14 300)" d={P.damma} className={fill.vowels} />
    </g>
  )
}

export function Logo({
  variant,
  tone = 'light',
  label,
  className = '',
}: {
  variant: LogoVariant
  tone?: LogoTone
  label?: string
  className?: string
}) {
  const [width, height] = VIEWBOX[variant]
  const words = WORDS[tone]
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={`block w-auto shrink-0 ${className}`}
      {...a11y}
    >
      {variant !== 'full' && <Mark tone={tone} />}
      {variant === 'latin' && (
        <>
          <path
            transform="translate(124 77) scale(0.079)"
            d={P.moubine}
            className={words.letters}
          />
          <path
            transform="translate(229.9 111) scale(0.0285)"
            d={P.institut}
            className={words.vowels}
          />
        </>
      )}
      {variant === 'arabic' && (
        <ArabicName tone={tone} transform="translate(119 84) scale(0.098)" />
      )}
      {variant === 'full' && (
        <>
          <ArabicName tone={tone} transform="translate(141 574) scale(0.66)" />
          <path
            transform="translate(60 1165) scale(0.2025)"
            d={P.moubine}
            className={words.letters}
          />
          <path
            transform="translate(239.9 1275) scale(0.098)"
            d={P.institut}
            className={words.vowels}
          />
        </>
      )}
    </svg>
  )
}
