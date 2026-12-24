import { notFound } from 'next/navigation'

// Any path without a page (`/xyz`, `/ar/xyz`) gets the localized not-found page inside the layout.
export default function CatchAllPage() {
  notFound()
}
