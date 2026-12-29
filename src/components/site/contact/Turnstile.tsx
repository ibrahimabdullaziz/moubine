'use client'

import Script from 'next/script'
import { useEffect } from 'react'

declare global {
  interface Window {
    turnstile?: { reset: () => void }
  }
}

/**
 * Cloudflare's anti-spam check, loaded on the contact page only. It adds the hidden field the
 * server action verifies. A token works once, so `resetKey` (the form's last answer) asks for a
 * new one after a failed send.
 */
export function Turnstile({ siteKey, resetKey }: { siteKey: string; resetKey: string }) {
  useEffect(() => {
    window.turnstile?.reset()
  }, [resetKey])

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
      />
      <div className="cf-turnstile" data-sitekey={siteKey} />
    </>
  )
}
