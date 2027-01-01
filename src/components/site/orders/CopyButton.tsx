'use client'

import { useState } from 'react'

import { Icon } from '@/components/ui/Icon'

/**
 * Copies one transfer detail. It changes its own label for two seconds so the visitor knows it
 * worked, and says so to screen readers. Without JavaScript the detail is still on the page to
 * select by hand.
 */
export function CopyButton({
  value,
  label,
  done,
}: {
  value: string
  /** "Copier" (the name also says what: the parent passes it with the field's name). */
  label: string
  /** "Copié". */
  done: string
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the detail is still visible to copy by hand.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className="inline-flex min-h-11 items-center gap-2 rounded-pill px-3 text-base text-green underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
    >
      <Icon name={copied ? 'check' : 'copy'} size={18} />
      <span>{copied ? done : label}</span>
    </button>
  )
}
