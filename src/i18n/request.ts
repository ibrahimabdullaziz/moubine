import { notFound } from 'next/navigation'
import * as rootParams from 'next/root-params'
import { getRequestConfig } from 'next-intl/server'

import { isLocale } from './locales'

/**
 * The language comes from the `[locale]` root segment through `next/root-params`, so pages stay
 * static without `setRequestLocale`. Server Actions and Route Handlers cannot read root params:
 * they pass the language explicitly, e.g. `getTranslations({ locale, namespace })`.
 */
export default getRequestConfig(async ({ locale: override }) => {
  const locale = override ?? (await rootParams.locale())
  if (!isLocale(locale)) notFound()

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  }
})
