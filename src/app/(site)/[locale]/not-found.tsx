import { NotFoundPage } from '@/components/site/shell/NotFoundPage'

/**
 * Status 404 and `noindex` come with the first HTML. Its body is still empty until JavaScript
 * runs: with two root layouts (the site and the Payload panel), Next renders a `notFound()` from
 * a page through an empty error shell. See PROGRESS.md, plan 10.
 */
export default function NotFound() {
  return <NotFoundPage />
}
