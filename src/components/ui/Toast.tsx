'use client'

import { Toast as Primitive } from 'radix-ui'
import { useEffect, useState } from 'react'

import { cn } from './cn'
import { Icon } from './Icon'

/**
 * A short confirmation after an action: "IBAN copié", "Note enregistrée". From Radix: announced
 * politely to screen readers, paused on hover and focus, closed by swiping or Escape.
 * Put one `<Toaster>` on the pages that need it (not in the public layout, to keep its
 * JavaScript off the other pages), then call `toast('…')` from any client component.
 * Never the only trace of something important: errors stay next to the field.
 */
type ToastItem = { id: number; message: string; tone: 'success' | 'danger' }

let nextId = 1
const listeners = new Set<(item: ToastItem) => void>()

export function toast(message: string, tone: ToastItem['tone'] = 'success') {
  const item = { id: nextId++, message, tone }
  listeners.forEach((listener) => listener(item))
}

export function Toaster({
  label,
  closeLabel,
  duration = 4000,
}: {
  /** Name of the notification region, e.g. "Notifications". */
  label: string
  closeLabel: string
  duration?: number
}) {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => {
    const add = (item: ToastItem) => setItems((current) => [...current.slice(-2), item])
    listeners.add(add)
    return () => {
      listeners.delete(add)
    }
  }, [])

  return (
    <Primitive.Provider label={label} duration={duration} swipeDirection="down">
      {items.map((item) => (
        <Primitive.Root
          key={item.id}
          type={item.tone === 'danger' ? 'foreground' : 'background'}
          onOpenChange={(open) => {
            if (!open) setItems((current) => current.filter(({ id }) => id !== item.id))
          }}
          className={cn(
            'flex items-center gap-3 rounded-[18px] bg-green py-3 ps-5 pe-2 text-paper',
            'data-[state=closed]:animate-fade-out data-[state=open]:animate-pop-in',
            'data-[swipe=end]:animate-fade-out data-[swipe=move]:translate-y-(--radix-toast-swipe-move-y)',
          )}
        >
          <Icon
            name={item.tone === 'danger' ? 'alert' : 'check'}
            className="text-gold"
          />
          <Primitive.Description className="flex-1">{item.message}</Primitive.Description>
          <Primitive.Close
            aria-label={closeLabel}
            className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-green-light"
          >
            <Icon name="close" size={20} />
          </Primitive.Close>
        </Primitive.Root>
      ))}
      <Primitive.Viewport className="fixed inset-x-0 bottom-0 z-50 mx-auto flex w-[min(440px,100vw)] flex-col gap-2.5 p-4 outline-none" />
    </Primitive.Provider>
  )
}
