/**
 * Click events for Umami (plan 35), written as data attributes on the link itself: Umami's script
 * records them on its own, so the site ships no tracking code of its own, and without the script
 * they do nothing. Only where the visitor clicked and what they chose: never who they are.
 *
 *   <ButtonLink href="/book" {...track('book', { location: 'hero' })}>
 */
export type TrackEvent = 'book' | 'whatsapp' | 'subject'

export type TrackProps = Record<`data-${string}`, string>

export function track(event: TrackEvent, data: Record<string, string> = {}): TrackProps {
  const props: TrackProps = { 'data-umami-event': event }
  for (const [key, value] of Object.entries(data)) props[`data-umami-event-${key}`] = value
  return props
}
