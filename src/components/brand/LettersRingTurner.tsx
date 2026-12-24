'use client'

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'

import { cn } from '@/components/ui/cn'
import { Icon } from '@/components/ui/Icon'
import type { Letter } from '@/data/letters'

import { indexAt, shortestSteps, swipeSteps } from './ringMath'

/**
 * The interactive part of `LettersRing`. It renders the whole ring, so the server HTML is
 * complete (alif on top) and the page looks the same without JavaScript.
 *
 * Turning: a tap on a letter, the two buttons, the arrow keys, or a swipe. The ring turns along
 * the shorter way and only by `transform`; `prefers-reduced-motion` makes the turn instant
 * (globals.css). Vertical scrolling stays with the browser (`touch-action: pan-y`).
 *
 * Keyboard: only the letter on top is in the Tab order (roving tabindex). Left and right turn the
 * ring as they look on screen, in every language: the next letter is on the left.
 */
export function LettersRingTurner({
  letters,
  labels,
  book,
  rise = false,
}: {
  letters: Letter[]
  labels: { ring: string; next: string; previous: string }
  /** The open book under the big letter, rendered on the server. */
  book: ReactNode
  rise?: boolean
}) {
  const count = letters.length
  const step = 360 / count
  const [turn, setTurn] = useState(0)
  const active = indexAt(turn, count)
  const current = letters[active]!

  const letterRefs = useRef<(HTMLButtonElement | null)[]>([])
  const focusFollows = useRef(false)
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null)
  const swiped = useRef(false)

  // A keyboard turn that started on a letter moves the focus to the new letter on top.
  useEffect(() => {
    if (!focusFollows.current) return
    focusFollows.current = false
    letterRefs.current[active]?.focus({ preventScroll: true })
  }, [active])

  const turnBy = (steps: number) => setTurn((value) => value + steps)
  const turnTo = (index: number) =>
    setTurn((value) => value + shortestSteps(indexAt(value, count), index, count))

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => void> = {
      ArrowLeft: () => turnBy(1),
      ArrowRight: () => turnBy(-1),
      Home: () => turnTo(0),
      End: () => turnTo(count - 1),
    }
    const action = keys[event.key]
    if (!action) return
    event.preventDefault()
    focusFollows.current = letterRefs.current.includes(event.target as HTMLButtonElement)
    action()
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    swiped.current = false
    swipe.current =
      event.pointerType === 'mouse'
        ? null
        : { id: event.pointerId, x: event.clientX, y: event.clientY }
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current
    swipe.current = null
    if (!start || start.id !== event.pointerId) return
    const steps = swipeSteps(event.clientX - start.x, event.clientY - start.y)
    if (steps === 0) return
    swiped.current = true
    turnBy(steps)
  }
  // The tap that ends a swipe is not also a tap on the letter under the finger.
  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!swiped.current) return
    swiped.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    // Left to right in every language on purpose: the ring reads right to left like the alphabet.
    <div dir="ltr" onKeyDown={onKeyDown} className="relative h-full">
      <div
        role="group"
        aria-label={labels.ring}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
        onClickCapture={onClickCapture}
        className={cn(
          'pointer-events-auto absolute top-[132px] left-1/2 aspect-square w-[clamp(920px,97.3vw,1400px)] -translate-x-1/2 touch-pan-y rounded-full bg-green-light shadow-glow-letters select-none',
          rise && 'animate-disc-rise',
        )}
      >
        <div
          lang="ar"
          className="absolute inset-0 transition-transform duration-(--dur-3) ease-soft"
          style={{ transform: `rotate(${turn * step}deg)` }}
        >
          {letters.map((letter, index) => (
            <button
              key={letter.order}
              ref={(node) => {
                letterRefs.current[index] = node
              }}
              type="button"
              aria-label={letter.name}
              aria-current={index === active || undefined}
              tabIndex={index === active ? 0 : -1}
              onClick={() => turnTo(index)}
              // The button is a thin slice from the rim to the centre, turned into place: only
              // the letter itself takes taps, and the focus ring goes around the letter.
              className="group pointer-events-none absolute top-0 left-1/2 -ml-[42px] flex h-1/2 w-[84px] origin-bottom justify-center pt-[18px] outline-none"
              style={{ transform: `rotate(${-index * step}deg)` }}
            >
              <span
                className={cn(
                  'pointer-events-auto flex min-w-11 cursor-pointer justify-center rounded-field',
                  'font-display text-[clamp(42px,4.2vw,60px)] leading-[1.4]',
                  'group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-current',
                  index === active ? 'text-gold' : 'text-letter-ring',
                )}
              >
                {letter.letter}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[clamp(248px,20vw,284px)] flex flex-col items-center px-5 text-center">
        <div className="pointer-events-auto flex items-center justify-center gap-[clamp(20px,5vw,72px)]">
          <TurnButton label={labels.next} icon="chevron-start" onClick={() => turnBy(1)} />
          <p
            lang="ar"
            dir="rtl"
            aria-hidden
            className="w-[1.5em] font-display text-[clamp(116px,11vw,156px)] leading-[1.32] text-gold"
          >
            {current.letter}
          </p>
          <TurnButton label={labels.previous} icon="chevron-end" onClick={() => turnBy(-1)} />
        </div>
        <div className="mt-1.5 w-[clamp(124px,11vw,158px)]">{book}</div>
        <div aria-live="polite" aria-atomic>
          <p dir="auto" className="mt-3.5 font-display text-[27px] leading-[1.5] text-paper">
            {current.name}
          </p>
          <p dir="auto" className="text-muted-on-dark">
            {current.articulation}
          </p>
        </div>
      </div>
    </div>
  )
}

function TurnButton({
  label,
  icon,
  onClick,
}: {
  label: string
  icon: 'chevron-start' | 'chevron-end'
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-13 flex-none cursor-pointer items-center justify-center rounded-full border border-outline-on-dark text-paper transition-transform duration-(--dur-1) ease-soft active:scale-95"
    >
      <Icon name={icon} mirror={false} />
    </button>
  )
}
