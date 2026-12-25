import type { ReactNode } from 'react'

/** The admin panel's text when filled, else the original from messages/{locale}.json. */
export function filled(value: string | null | undefined, fallback: string): string {
  return value?.trim() ? value : fallback
}

/** The admin panel's rows (steps, chat) when there are any, else the original ones. */
export function rows<T>(value: T[] | null | undefined, fallback: T[]): T[] {
  return value?.length ? value : fallback
}

/**
 * Times, dates and prices inside a sentence, each in its own <bdi>, so "17:30" keeps its order
 * inside Arabic text. A run starts and ends with a digit: the full stop after it stays outside.
 */
export function isolateNumbers(text: string): ReactNode[] {
  return text
    .split(/(\d(?:[\d:.,/]*\d)?)/)
    .map((part, index) => (index % 2 ? <bdi key={index}>{part}</bdi> : part))
}

/** Puts `name` in place of `{name}`, in a <bdi> so a Latin name keeps its order in Arabic. */
export function withName(text: string, name: string): ReactNode[] {
  return text
    .split('{name}')
    .flatMap((part, index) => (index ? [<bdi key={index}>{name}</bdi>, part] : [part]))
}
