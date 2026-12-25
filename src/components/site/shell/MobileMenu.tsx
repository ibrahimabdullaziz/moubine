'use client'

import { track } from '@/components/site/track'
import { buttonClasses } from '@/components/ui/Button'
import { cn } from '@/components/ui/cn'
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/i18n/navigation'
import { directionOf, type Locale } from '@/i18n/locales'

import type { NavItem } from './nav'

export type MobileMenuTexts = {
  open: string
  title: string
  close: string
  navLabel: string
  account: string
  languages: string
  book: string
  whatsapp: string
}

/**
 * The menu button of the small-screen header and the panel it opens: the same links as the wide
 * header ("Mon espace" included), the two ways to start (booking first, WhatsApp second), and the
 * other languages.
 * Each link also closes the panel: going to another course keeps the same page component, and
 * with it the panel's state.
 */
export function MobileMenu({
  tone,
  items,
  languages,
  whatsappHref,
  texts,
  className,
}: {
  tone: 'light' | 'dark'
  items: readonly NavItem[]
  languages: readonly { locale: Locale; name: string; href: string }[]
  whatsappHref: string
  texts: MobileMenuTexts
  className?: string
}) {
  return (
    <Sheet>
      <SheetTrigger
        aria-label={texts.open}
        className={cn(
          'flex size-12 cursor-pointer items-center justify-center rounded-full',
          tone === 'dark' ? 'text-paper' : 'text-green',
          className,
        )}
      >
        <Icon name="menu" size={28} />
      </SheetTrigger>
      <SheetContent title={texts.title} closeLabel={texts.close} tone={tone}>
        <nav aria-label={texts.navLabel}>
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.href}>
                <SheetClose asChild>
                  <Link
                    href={item.href}
                    aria-current={item.current}
                    className="flex min-h-12 items-center py-2 font-display text-[26px] leading-[1.3] no-underline"
                  >
                    {item.label}
                  </Link>
                </SheetClose>
              </li>
            ))}
            <li>
              <SheetClose asChild>
                <Link
                  href="/account"
                  className="flex min-h-12 items-center py-2 font-display text-[26px] leading-[1.3] no-underline"
                >
                  {texts.account}
                </Link>
              </SheetClose>
            </li>
          </ul>
        </nav>

        <div className="flex flex-col gap-3">
          <SheetClose asChild>
            <Link
              href="/book"
              className={buttonClasses({ variant: 'primary', tone, block: true })}
              {...track('book', { location: 'menu' })}
            >
              {texts.book}
            </Link>
          </SheetClose>
          <SheetClose asChild>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: 'secondary', tone, block: true })}
              {...track('whatsapp', { location: 'menu' })}
            >
              <Icon name="chat" />
              <span>{texts.whatsapp}</span>
            </a>
          </SheetClose>
        </div>

        <div
          className={cn(
            'mt-auto border-t pt-4',
            tone === 'dark' ? 'border-line-on-dark' : 'border-line',
          )}
        >
          <p className={cn('text-base', tone === 'dark' ? 'text-muted-on-dark' : 'text-muted')}>
            {texts.languages}
          </p>
          <ul className="flex flex-wrap gap-x-6">
            {languages.map((language) => (
              <li key={language.locale}>
                <a
                  href={language.href}
                  hrefLang={language.locale}
                  lang={language.locale}
                  dir={directionOf(language.locale)}
                  className="inline-flex min-h-12 items-center underline underline-offset-[6px]"
                >
                  {language.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </SheetContent>
    </Sheet>
  )
}
