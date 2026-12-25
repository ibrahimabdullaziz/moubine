'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/** Scroll distance, in pixels, that counts as a change of direction: ignores a trembling finger. */
const THRESHOLD = 6

/**
 * The site header's only script. It writes two attributes on <html>, which CSS reads:
 *
 * - `data-header-hidden` while the visitor scrolls down, so the header slides away; scrolling up,
 *   or moving the keyboard focus into it, brings it back.
 * - `data-past-booking` once the page's main button (`data-main-action`: booking on most pages,
 *   the courses on the 404) has scrolled out of view at the top: the header's booking button and
 *   the mobile booking bar then show, never two main buttons on screen at once.
 *
 * Without JavaScript neither is set: the header simply scrolls with the page and the booking
 * button at the top of the page stays the way to book.
 */
export function HeaderScroll({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const header = ref.current
    if (!header) return
    const root = document.documentElement
    let lastY = window.scrollY
    let frame = 0

    const update = () => {
      frame = 0
      const y = window.scrollY
      if (y <= header.offsetHeight) root.removeAttribute('data-header-hidden')
      else if (y > lastY + THRESHOLD && !header.contains(document.activeElement)) {
        root.setAttribute('data-header-hidden', '')
      } else if (y < lastY - THRESHOLD) root.removeAttribute('data-header-hidden')
      else return
      lastY = y
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onFocus = () => root.removeAttribute('data-header-hidden')

    window.addEventListener('scroll', onScroll, { passive: true })
    header.addEventListener('focusin', onFocus)

    const start = document.querySelector('[data-main-action]')
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return
      root.toggleAttribute(
        'data-past-booking',
        !entry.isIntersecting && entry.boundingClientRect.bottom <= 0,
      )
    })
    if (start) observer.observe(start)
    // A page without a main button of its own keeps the header's from the start.
    else root.setAttribute('data-past-booking', '')

    return () => {
      window.removeEventListener('scroll', onScroll)
      header.removeEventListener('focusin', onFocus)
      observer.disconnect()
      if (frame) cancelAnimationFrame(frame)
      root.removeAttribute('data-header-hidden')
      root.removeAttribute('data-past-booking')
    }
  }, [])

  return (
    <header ref={ref} className={className}>
      {children}
    </header>
  )
}
