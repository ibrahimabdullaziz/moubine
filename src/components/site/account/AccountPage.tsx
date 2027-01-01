import type { ReactNode } from 'react'

import { Breadcrumb, type Crumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import type { LocalizedPage } from '@/i18n/alternates'

/**
 * The frame of every account page: breadcrumb, title, a line under it, then the content. Built
 * from the same parts as the other inner pages (there is no screen for these in the design).
 * The pages behind it read the session or a token from the request, so none is static or indexed.
 */
export function AccountPage({
  page,
  crumbs,
  title,
  lead,
  children,
}: {
  page: LocalizedPage
  crumbs: readonly Crumb[]
  title: string
  lead?: string
  children: ReactNode
}) {
  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-section">
        <Breadcrumb items={crumbs} />
        <h1 className="mt-6 font-display text-[clamp(34px,4.2vw,58px)] leading-[1.1] font-normal text-balance ar:leading-[1.3]">
          {title}
        </h1>
        {lead && <p className="mt-5 mb-10 max-w-[34em] text-xl text-muted">{lead}</p>}
        {!lead && <div className="mb-10" />}
        {children}
      </section>
    </SiteShell>
  )
}
