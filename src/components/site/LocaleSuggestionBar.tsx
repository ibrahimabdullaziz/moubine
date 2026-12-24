'use client'

import { useState, useSyncExternalStore } from 'react'

import { directionOf, isLocale, type Locale } from '@/i18n/locales'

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
 * A small closable bar that suggests the page in the visitor's browser language. It is decided in
 * the browser only, so the static HTML stays the same for everyone and the page never redirects.
 */
export function LocaleSuggestionBar({
  current,
  links,
  texts,
}: {
  current: Locale
  links: Record<Locale, string>
  texts: SuggestionTexts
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
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b px-4 py-2 text-sm"
    >
      <p>{text.message}</p>
      <a
        href={links[suggested]}
        hrefLang={suggested}
        className="inline-flex min-h-11 items-center underline"
      >
        {text.action}
      </a>
      <button type="button" onClick={close} className="inline-flex min-h-11 items-center px-2">
        {text.dismiss}
      </button>
    </aside>
  )
}
