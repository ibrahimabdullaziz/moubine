'use client'

import { useState, useSyncExternalStore } from 'react'

import { directionOf, isLocale, type Locale } from '@/i18n/locales'
import { cn } from '@/components/ui/cn'

export type SuggestionTexts = Record<Locale, { message: string; action: string; dismiss: string }>

const STORAGE_KEY = 'moubine:locale-suggestion-dismissed'

const subscribe = () => () => {}

/** The visitor's first browser language that the site offers, unless they closed the bar before. */
function browserSuggestion(): Locale | null {
  try {
    if (localStorage.getItem(STORAGE_KEY)) return null
  } catch {
    // Storage blocked (private mode): still suggest, just don't remember the choice.
  }
  for (const tag of navigator.languages) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }
  return null
}

/**
 * A small closable card that suggests the page in the visitor's browser language. It is decided in
 * the browser only, so the static HTML stays the same for everyone and the page never redirects.
 * It floats over the bottom of the screen: it appears after the page has loaded, and in the flow
 * it pushed the whole page down (CLS).
 */
export function LocaleSuggestionBar({
  current,
  links,
  texts,
  raised = false,
}: {
  current: Locale
  links: Record<Locale, string>
  texts: SuggestionTexts
  /** Course pages: sits above the small-screen booking bar once that bar shows. */
  raised?: boolean
}) {
  // null on the server and during hydration, so the static HTML has no bar.
  const suggested = useSyncExternalStore(subscribe, browserSuggestion, () => null)
  const [closed, setClosed] = useState(false)

  if (!suggested || suggested === current || closed) return null
  const text = texts[suggested]

  function close() {
    setClosed(true)
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch {
      // Storage blocked: the bar stays closed until the next page.
    }
  }

  return (
    <aside
      lang={suggested}
      dir={directionOf(suggested)}
      aria-label={text.message}
      className={cn(
        'fixed inset-x-3 bottom-3 z-50 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-panel border border-line bg-paper py-3 ps-5 pe-3 text-base text-green md:start-auto md:end-6 md:bottom-6 md:max-w-md',
        raised &&
          'max-md:[html[data-past-booking]_&]:bottom-[calc(92px+env(safe-area-inset-bottom))]',
      )}
    >
      <p className="basis-full">{text.message}</p>
      <a
        href={links[suggested]}
        hrefLang={suggested}
        className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
      >
        {text.action}
      </a>
      <button
        type="button"
        onClick={close}
        className="inline-flex min-h-11 items-center px-2 text-muted"
      >
        {text.dismiss}
      </button>
    </aside>
  )
}
