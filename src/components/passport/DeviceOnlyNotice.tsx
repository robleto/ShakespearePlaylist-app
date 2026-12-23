'use client'

import { useState } from 'react'
import { useAccount } from '@/components/account/AccountProvider'
import { usePlaybook } from '@/hooks/usePlaybook'
import { useCollection } from '@/collections/context'

const DISMISS_KEY = 'device-only-notice-dismissed-at'

/*
 * Signed out, stamps live only in this browser: clearing site data, a
 * private window or Safari's 7-day purge loses them. Say so plainly,
 * just above the dock, until the holder signs in. Dismissing hides it
 * for this tab session, and a new stamp brings it back.
 */
export function DeviceOnlyNotice() {
  const { status, openAccount } = useAccount()
  const { stamps, hydrated } = usePlaybook()
  const { visit, visits } = useCollection().vocab
  const [dismissedAt, setDismissedAt] = useState(() => {
    if (typeof window === 'undefined') return 0
    return Number(window.sessionStorage.getItem(DISMISS_KEY)) || 0
  })

  const count = stamps.length
  if (status !== 'signed-out' || !hydrated || count === 0 || count <= dismissedAt) return null

  function dismiss() {
    window.sessionStorage.setItem(DISMISS_KEY, String(count))
    setDismissedAt(count)
  }

  return (
    <div className="device-notice" role="status">
      <span className="device-notice-text">
        <strong>
          {count} {count === 1 ? visit : visits}
        </strong>{' '}
        saved only on this device
      </span>
      <button type="button" className="device-notice-cta" onClick={openAccount}>
        Sign in to keep
      </button>
      <button type="button" className="device-notice-x" aria-label="Dismiss" onClick={dismiss}>
        ×
      </button>
    </div>
  )
}
