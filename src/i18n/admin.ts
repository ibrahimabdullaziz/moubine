import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'

/**
 * Admin panel text lives in messages/{fr,ar,en}.json under "Admin", like the rest of the site.
 * Payload takes labels as { fr, ar, en } records and shows the one matching the panel language.
 */
const catalogs = { fr: fr.Admin, ar: ar.Admin, en: en.Admin }

export type AdminLanguage = keyof typeof catalogs
export const ADMIN_LANGUAGES = Object.keys(catalogs) as AdminLanguage[]

type Paths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>
}[keyof T & string]

export type AdminKey = Paths<typeof fr.Admin>

/** Field names with a shared label under `Admin.fields`. */
export type SharedFieldName = keyof typeof fr.Admin.fields

function lookup(language: AdminLanguage, key: AdminKey): string {
  let node: unknown = catalogs[language]
  for (const part of key.split('.')) node = (node as Record<string, unknown>)[part]
  if (typeof node !== 'string')
    throw new Error(`Missing admin message "${key}" in ${language}.json`)
  return node
}

/** A label in every admin language, for Payload's `label`, `labels`, `description` and options. */
export function t(key: AdminKey): Record<AdminLanguage, string> {
  return { fr: lookup('fr', key), ar: lookup('ar', key), en: lookup('en', key) }
}

/** One message in the language of the current request, for validation and hook errors. */
export function tIn(language: string | undefined, key: AdminKey): string {
  const supported = ADMIN_LANGUAGES.find((code) => code === language)
  return lookup(supported ?? 'fr', key)
}
