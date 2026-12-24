import type { ReactNode } from 'react'

import { cn } from '@/components/ui/cn'

/**
 * WhatsApp-like messages: the conversation on the home page and the ready message before it is
 * sent. `from="institute"` is on the start side in white; `from="visitor"` on the end side in
 * gold-pale. Times and numbers inside go in <bdi>.
 */
export function ChatBubble({
  from,
  surface = 'paper',
  className,
  children,
}: {
  from: 'institute' | 'visitor'
  /** What it sits on: on a white or mint panel the visitor's bubble turns white too. */
  surface?: 'paper' | 'mint'
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'max-w-[84%] rounded-bubble px-5 py-3.5 text-[17px] leading-[1.6] text-green',
        from === 'institute' ? 'self-start bg-white' : 'self-end',
        from === 'visitor' && (surface === 'mint' ? 'bg-white' : 'bg-gold-pale'),
        className,
      )}
    >
      {children}
    </div>
  )
}

/**
 * The message the visitor is about to send, shown before WhatsApp opens (Confirm screen):
 * a label, the message in full, the action (a `WhatsAppLink` or the confirm button) and a note
 * saying what happens when they press it.
 */
export function MessagePreview({
  label,
  message,
  action,
  note,
  className,
}: {
  label: ReactNode
  message: ReactNode
  action: ReactNode
  note?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-4 rounded-[28px] bg-mint p-6', className)}>
      <p className="text-base font-medium">{label}</p>
      <ChatBubble from="visitor" surface="mint" className="max-w-full">
        {message}
      </ChatBubble>
      {action}
      {note && <p className="text-base">{note}</p>}
    </div>
  )
}
