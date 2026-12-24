'use client'

import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { toast } from '@/components/ui/Toast'
import { Tooltip } from '@/components/ui/Tooltip'

/** The two /design demos that need a click handler: a toast, and the copy button of the order page. */
export function ToastDemo({ label, message }: { label: string; message: string }) {
  return (
    <Button variant="secondary" size="sm" onClick={() => toast(message)}>
      {label}
    </Button>
  )
}

export function CopyDemo({ label, copied }: { label: string; copied: string }) {
  return (
    <Tooltip content={label}>
      <button
        type="button"
        aria-label={label}
        onClick={() => toast(copied)}
        className="flex size-12 cursor-pointer items-center justify-center rounded-full bg-mint text-green transition-transform duration-(--dur-1) ease-soft active:scale-95"
      >
        <Icon name="copy" />
      </button>
    </Tooltip>
  )
}
