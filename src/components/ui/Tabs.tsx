'use client'

import { Tabs as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'

import { cn } from './cn'

/**
 * Views of the same page, with the underline style of the dashboard menu (gold-dark line under
 * the current one). From Radix: arrow keys move between tabs, in the reading direction.
 * Content that search engines must read never goes in a hidden tab.
 */
export const Tabs = Primitive.Root

export function TabsList({ className, ...props }: ComponentProps<typeof Primitive.List>) {
  return (
    <Primitive.List
      className={cn('flex gap-8 overflow-x-auto border-b border-line', className)}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger
      className={cn(
        '-mb-px flex min-h-11 cursor-pointer items-center border-b-2 border-transparent py-2.5 whitespace-nowrap text-green',
        'hover:border-line data-[state=active]:border-gold-dark data-[state=active]:font-medium',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content className={cn('pt-6', className)} {...props} />
}
