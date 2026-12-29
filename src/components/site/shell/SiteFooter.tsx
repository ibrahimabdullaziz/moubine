import { getLocale, getTranslations } from 'next-intl/server'

import { Arch } from '@/components/brand/Arch'
import { Logo } from '@/components/brand/Logo'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { getPublicSettings } from '@/data/settings'
import { switcherLinks, type LocalizedPage } from '@/i18n/alternates'
import { directionOf, LOCALES } from '@/i18n/locales'
import { Link } from '@/i18n/navigation'

const LEGAL = [
  ['about', '/about'],
  ['contact', '/contact'],
  ['legal', '/legal-notice'],
  ['terms', '/terms'],
  ['privacy', '/privacy'],
] as const

/**
 * The end of every public page, from docs/design/screens: the motto with both ways to start, the
 * gold arch holding the full logo, then the dark strip with the WhatsApp number and the legal pages.
 * The strip also lists the other languages (plan 10), in the same style as the legal links.
 */
export async function SiteFooter({ page }: { page: LocalizedPage }) {
  const t = await getTranslations('Shell')
  const tLocale = await getTranslations('Locale')
  const tSite = await getTranslations('Site')
  const current = await getLocale()
  const { whatsappNumber } = await getPublicSettings()
  const languageLinks = switcherLinks(page)

  return (
    <footer className="bg-green text-paper">
      <div className="relative flex min-h-[clamp(724px,66vw,950px)] flex-col items-center gap-8 overflow-hidden px-5 pt-[clamp(72px,8vw,116px)] text-center">
        <h2 className="text-h2 leading-[1.16] ar:leading-[1.4]">{t('footer.slogan')}</h2>
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-3">
          <ButtonLink href="/book" tone="dark" {...track('book', { location: 'footer' })}>
            {t('book')}
          </ButtonLink>
          <WhatsAppLink tone="dark" tracking={track('whatsapp', { location: 'footer' })}>
            {t('whatsapp')}
          </WhatsAppLink>
        </div>
        {/* Centred by its physical left edge on purpose: the arch is the same in both directions. */}
        <div className="absolute bottom-[clamp(-190px,-11vw,-110px)] left-1/2 flex h-[clamp(461px,52.9vw,760px)] w-[clamp(340px,39vw,560px)] -translate-x-1/2 justify-center">
          <Arch ratio={760 / 560} className="absolute inset-0 w-full text-gold" />
          <div className="relative flex flex-col items-center gap-3.5 pt-[clamp(84px,9.4vw,138px)]">
            <Logo
              variant="full"
              tone="gold"
              label={tSite('name')}
              className="h-[clamp(196px,21vw,300px)]"
            />
            <span className="text-[clamp(15px,1.35vw,19px)] font-medium text-green">
              {t('footer.tagline')}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-green-deep">
        <div className="mx-auto flex max-w-[1248px] flex-wrap justify-between gap-x-10 gap-y-3 px-page py-7 text-base text-muted-on-dark">
          <p>
            {whatsappNumber
              ? t.rich('footer.nameWithNumber', {
                  number: whatsappNumber,
                  bdi: (chunks) => <bdi dir="ltr">{chunks}</bdi>,
                })
              : t('footer.name')}
          </p>
          <nav aria-label={t('footer.linksLabel')}>
            <ul className="flex flex-wrap gap-x-7 gap-y-2.5">
              {LEGAL.map(([key, href]) => (
                <li key={key}>
                  <Link href={href} className="underline hover:text-paper">
                    {t(`footer.${key}`)}
                  </Link>
                </li>
              ))}
              {LOCALES.filter((locale) => locale !== current).map((locale) => (
                <li key={locale}>
                  <a
                    href={languageLinks[locale]}
                    hrefLang={locale}
                    lang={locale}
                    dir={directionOf(locale)}
                    className="leading-[1.6] underline hover:text-paper"
                  >
                    {tLocale(`names.${locale}`)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  )
}
