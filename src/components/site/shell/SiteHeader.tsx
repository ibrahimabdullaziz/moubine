import { getLocale, getTranslations } from 'next-intl/server'

import { Logo } from '@/components/brand/Logo'
import { track } from '@/components/site/track'
import { buttonClasses } from '@/components/ui/Button'
import { cn } from '@/components/ui/cn'
import { Icon } from '@/components/ui/Icon'
import { getTeachers } from '@/data/content'
import { getPublicSettings } from '@/data/settings'
import { buildWhatsAppUrl } from '@/domain/messages/whatsapp'
import { switcherLinks, type LocalizedPage } from '@/i18n/alternates'
import { directionOf, isLocale, LOCALES, type Locale } from '@/i18n/locales'
import { Link } from '@/i18n/navigation'

import { HeaderScroll } from './HeaderScroll'
import { MobileMenu } from './MobileMenu'
import { currentIn, NAV_SECTIONS, type NavItem } from './nav'

/**
 * The one language the header offers, as in the designs; the menu and the footer list them all.
 * English pages offer Arabic like French ones: "Français" is too long for a 390px header.
 */
const HEADER_LANGUAGE: Record<Locale, Locale> = { fr: 'ar', ar: 'fr', en: 'ar' }

/**
 * The header of every public page, from docs/design/screens (Main, Course, Article and their
 * mobile versions). `tone` is the background under it: `dark` over a green hero, `light` on paper.
 *
 * Wide screens: logo, the four sections, one other language, "Mon espace" and WhatsApp. Small
 * screens: logo, the language, a WhatsApp icon and the menu. Once the visitor has scrolled past
 * the page's main button, a short booking button joins them; on small screens it takes the
 * place of the language, and the French and English logo shrinks to its mark to make room.
 * `stickyBooking` pages (courses) have the bottom bar instead on small screens.
 *
 * Nothing here reads the session: "Mon espace" is the same link for everyone, so pages stay static.
 */
export async function SiteHeader({
  page,
  tone,
  stickyBooking = false,
}: {
  page: LocalizedPage
  tone: 'light' | 'dark'
  stickyBooking?: boolean
}) {
  const current = await getLocale()
  const locale: Locale = isLocale(current) ? current : 'fr'
  const t = await getTranslations('Shell')
  const tLocale = await getTranslations('Locale')
  const tSite = await getTranslations('Site')
  const { whatsappNumber } = await getPublicSettings()
  const teachers = await getTeachers(locale)
  const manyTeachers = teachers.length > 1
  const onlyTeacher = teachers.length === 1 ? teachers[0]?.slug : null
  const whatsappHref = buildWhatsAppUrl(whatsappNumber)
  const languageLinks = switcherLinks(page)
  const other = HEADER_LANGUAGE[locale]
  const dark = tone === 'dark'
  const latin = locale !== 'ar'

  const items: NavItem[] = NAV_SECTIONS.map(([key, href]) => ({
    // "Enseignant" until a second teacher joins (plan 13).
    label: t(key === 'teacher' && manyTeachers ? 'nav.teachers' : `nav.${key}`),
    key,
    href:
      key === 'teacher' && onlyTeacher
        ? { pathname: '/teachers/[slug]', params: { slug: onlyTeacher } }
        : href,
    current: currentIn(page.pathname, href),
  }))

  return (
    <HeaderScroll
      className={cn(
        'sticky top-0 z-40 transition-transform duration-(--dur-2) ease-soft',
        '[html[data-header-hidden]_&]:-translate-y-full',
        dark ? 'bg-green text-paper' : 'bg-paper text-green',
      )}
    >
      {/* Below 380px (small Android phones) the logo drops to its 40px minimum to make room. */}
      <div className="mx-auto flex max-w-[1248px] items-center justify-between gap-3 px-page py-[18px] min-[380px]:gap-6">
        <Link href="/" aria-label={tSite('name')} className="block flex-none">
          <Logo
            variant={latin ? 'latin' : 'arabic'}
            tone={tone}
            className={cn(
              'h-10 min-[380px]:h-[clamp(46px,4.2vw,58px)]',
              latin && 'max-lg:[html[data-past-booking]_&]:hidden',
            )}
          />
          {latin && (
            <Logo
              variant="mark"
              tone={tone}
              className={cn(
                'hidden h-10 min-[380px]:h-[46px]',
                'max-lg:[html[data-past-booking]_&]:block',
              )}
            />
          )}
        </Link>

        <nav aria-label={t('nav.label')} className="max-lg:hidden">
          <ul className="flex items-center gap-[clamp(20px,2.2vw,34px)] text-[17px]">
            {items.map((item) => (
              <li key={item.key}>
                <Link href={item.href} aria-current={item.current} className="block py-3">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-[clamp(4px,1.4vw,24px)] text-[17px]">
          <a
            href={languageLinks[other]}
            hrefLang={other}
            lang={other}
            dir={directionOf(other)}
            className={cn('block py-3 leading-6', 'max-lg:[html[data-past-booking]_&]:hidden')}
          >
            {tLocale(`names.${other}`)}
          </a>
          <Link href="/account" className="block py-3 max-lg:hidden">
            {t('nav.account')}
          </Link>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            {...track('whatsapp', { location: 'header' })}
            className={cn(
              'flex items-center gap-2.5 rounded-pill border-[1.5px] px-5 py-[9px] font-medium max-lg:hidden',
              // Below 1280px there is no room for both buttons: booking wins once it shows.
              'lg:max-xl:[html[data-past-booking]_&]:hidden',
              dark ? 'border-outline-on-dark hover:bg-green-light' : 'border-green hover:bg-mint',
            )}
          >
            <Icon name="chat" className={dark ? 'text-gold' : 'text-gold-dark'} />
            {t('whatsappShort')}
          </a>
          {/* The wrapper shows and hides it: the button's own `inline-flex` would fight `hidden`. */}
          <div
            className={cn(
              'hidden',
              stickyBooking
                ? 'md:[html[data-past-booking]_&]:block'
                : '[html[data-past-booking]_&]:block',
            )}
          >
            <Link
              href="/book"
              className={buttonClasses({ variant: 'primary', tone, size: 'sm' })}
              {...track('book', { location: 'header' })}
            >
              {t('bookShort')}
            </Link>
          </div>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('whatsapp')}
            {...track('whatsapp', { location: 'header' })}
            className={cn(
              'flex size-12 items-center justify-center rounded-full lg:hidden',
              dark ? 'text-gold' : 'text-gold-dark',
            )}
          >
            <Icon name="chat" size={27} />
          </a>
          <MobileMenu
            tone={tone}
            items={items}
            languages={LOCALES.filter((l) => l !== locale).map((l) => ({
              locale: l,
              name: tLocale(`names.${l}`),
              href: languageLinks[l],
            }))}
            whatsappHref={whatsappHref}
            texts={{
              open: t('menu.open'),
              title: t('menu.title'),
              close: t('menu.close'),
              navLabel: t('nav.label'),
              account: t('nav.account'),
              languages: t('menu.languages'),
              book: t('book'),
              whatsapp: t('whatsapp'),
            }}
            className="lg:hidden"
          />
        </div>
      </div>
    </HeaderScroll>
  )
}
