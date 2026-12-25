import { Banner } from '@payloadcms/ui'
import type { Payload } from 'payload'

import { countPlaceholders, PLACEHOLDER_COLLECTIONS } from '@/data/placeholders'
import { tIn } from '@/i18n/admin'

type Props = { payload: Payload; i18n: { language: string } }

/** On the dashboard: how much starter content is left, with a link to each list. */
export async function PlaceholderBanner({ payload, i18n }: Props) {
  const counts = await countPlaceholders(payload)
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  if (total === 0) return null

  const language = i18n.language
  const admin = payload.config.routes.admin
  const label = (slug: (typeof PLACEHOLDER_COLLECTIONS)[number]) => {
    const plural = payload.collections[slug].config.labels.plural
    if (typeof plural === 'string') return plural
    if (typeof plural === 'function') return slug
    return (plural as Record<string, string>)[language] ?? slug
  }

  return (
    <Banner type="info">
      <p>
        <strong>{tIn(language, 'placeholders.banner').replace('{count}', String(total))}</strong>{' '}
        {tIn(language, 'placeholders.noindex')}
      </p>
      <ul>
        {PLACEHOLDER_COLLECTIONS.filter((slug) => counts[slug] > 0).map((slug) => (
          <li key={slug}>
            <a href={`${admin}/collections/${slug}?where[isPlaceholder][equals]=true`}>
              {label(slug)}
            </a>{' '}
            <bdi>{counts[slug]}</bdi>
          </li>
        ))}
      </ul>
    </Banner>
  )
}
