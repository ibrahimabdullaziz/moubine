'use client'

import { DropdownMenu as Primitive } from 'radix-ui'
import type { ComponentProps, ReactNode } from 'react'

import { cn } from './cn'
import { Icon } from './Icon'

/**
 * A short list of actions under a button, like the account menu in the dashboards
 * ("Élève : [Prénom], moi"). From Radix: arrow keys, Escape, type-ahead, and focus back on the
 * button when it closes. For navigation between pages, use plain links instead.
 */
export const DropdownMenu = Primitive.Root
export const DropdownMenuTrigger = Primitive.Trigger
export const DropdownMenuGroup = Primitive.Group

export function DropdownMenuContent({
  align = 'end',
  className,
  children,
}: {
  align?: 'start' | 'center' | 'end'
  className?: string
  children: ReactNode
}) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        align={align}
        sideOffset={8}
        collisionPadding={12}
        className={cn(
          'z-50 flex min-w-[220px] flex-col rounded-[18px] border border-line bg-white p-1.5 text-green',
          'data-[state=closed]:animate-pop-out data-[state=open]:animate-pop-in',
          className,
        )}
      >
        {children}
      </Primitive.Content>
    </Primitive.Portal>
  )
}

export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-3 rounded-field px-3 outline-none select-none',
        'data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-mint',
        className,
      )}
      {...props}
    />
  )
}

/** One choice among several in the menu, like the profile being viewed (parent or child). */
export const DropdownMenuRadioGroup = Primitive.RadioGroup

export function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof Primitive.RadioItem>) {
  return (
    <Primitive.RadioItem
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-3 rounded-field ps-3 pe-3 outline-none select-none',
        'data-highlighted:bg-mint data-[state=checked]:font-medium',
        className,
      )}
      {...props}
    >
      <span className="flex size-5 flex-none items-center justify-center">
        <Primitive.ItemIndicator>
          <Icon name="check" size={20} strokeWidth={2.2} className="text-gold-dark" />
        </Primitive.ItemIndicator>
      </span>
      {children}
    </Primitive.RadioItem>
  )
}

export function DropdownMenuLabel({ children }: { children: ReactNode }) {
  return (
    <Primitive.Label className="px-3 pt-2 pb-1 text-base text-muted">{children}</Primitive.Label>
  )
}

export function DropdownMenuSeparator() {
  return <Primitive.Separator className="my-1.5 h-px bg-line" />
}
