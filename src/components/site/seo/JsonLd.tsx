import { jsonLdText, type JsonLdNode } from '@/domain/content/schema'

/** One JSON-LD block, rendered on the server into the page's HTML (plan 29). */
export function JsonLd({ data }: { data: JsonLdNode }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} />
  )
}
