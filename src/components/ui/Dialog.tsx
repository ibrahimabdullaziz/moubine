'use client'

import { Dialog as Primitive } from 'radix-ui'
import type { ReactNode } from 'react'

import { cn } from './cn'
import { Icon } from './Icon'

/**
 * A window over the page for a short decision ("Annuler cette séance ?"), from Radix: focus
 * stays inside, Escape and the close button close it, and focus goes back to the button that
 * opened it. A title is required; it is what screen readers announce.
 *
 *   <Dialog>
 *     <DialogTrigger asChild><Button>…</Button></DialogTrigger>
 *     <DialogContent title="…" closeLabel={t('close')}>…</DialogContent>
 *   </Dialog>
 *
 * `Sheet` is the same window coming in from the side, for the mobile menu.
 */
export const Dialog = Primitive.Root
export const DialogTrigger = Primitive.Trigger
export const DialogClose = Primitive.Close

const OVERLAY = cn(
  'fixed inset-0 z-50 bg-green-deep/55',
  'data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in',
)

export function DialogContent({
  title,
  description,
  closeLabel,
  className,
  children,
}: {
  title: ReactNode
  description?: ReactNode
  /** Name of the close button, e.g. "Fermer". */
  closeLabel: string
  className?: string
  children?: ReactNode
}) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className={OVERLAY} />
      <Primitive.Content
        // Without a description, tell Radix there is none instead of pointing to nothing.
        {...(description ? {} : { 'aria-describedby': undefined })}
        className={cn(
          'fixed start-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(560px,calc(100vw-2rem))]',
          '-translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-card bg-paper p-6 text-green sm:p-8',
          'ltr:-translate-x-1/2 rtl:translate-x-1/2',
          'data-[state=closed]:animate-pop-out data-[state=open]:animate-pop-in',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <Primitive.Title className="font-display text-[28px] leading-[1.3] font-medium">
            {title}
          </Primitive.Title>
          <CloseButton label={closeLabel} />
        </div>
        {description && (
          <Primitive.Description className="text-muted">{description}</Primitive.Description>
        )}
        {children}
      </Primitive.Content>
    </Primitive.Portal>
  )
}

/** The panel from the side (the inline end: right in French, left in Arabic). */
export function SheetContent({
  title,
  closeLabel,
  tone = 'light',
  className,
  children,
}: {
  title: ReactNode
  closeLabel: string
  tone?: 'light' | 'dark'
  className?: string
  children?: ReactNode
}) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className={OVERLAY} />
      <Primitive.Content
        aria-describedby={undefined}
        className={cn(
          'fixed inset-y-0 end-0 z-50 flex w-[min(420px,88vw)] flex-col gap-6 overflow-y-auto p-6',
          'data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in',
          tone === 'light' ? 'bg-paper text-green' : 'bg-green text-paper',
          className,
        )}
      >
        <div className="flex items-center justify-between gap-4">
          <Primitive.Title className="font-display text-2xl leading-[1.3] font-medium">
            {title}
          </Primitive.Title>
          <CloseButton label={closeLabel} />
        </div>
        {children}
      </Primitive.Content>
    </Primitive.Portal>
  )
}

export const Sheet = Primitive.Root
export const SheetTrigger = Primitive.Trigger
export const SheetClose = Primitive.Close

function CloseButton({ label }: { label: string }) {
  return (
    <Primitive.Close
      aria-label={label}
      className="-me-2 flex size-12 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-current/10"
    >
      <Icon name="close" size={24} />
    </Primitive.Close>
  )
}
