'use client'

import { useState, useSyncExternalStore } from 'react'
import { authClient } from '@/lib/auth/client'
import { isNativeApp } from '@/lib/native'
import { startNativeOAuth } from '@/lib/native-oauth'

/*
 * Sign in with Apple. App Store guideline 4.8 requires it in the app,
 * because the app offers Google, and the website offers it too.
 *
 * Neon's hosted auth runs every social sign-in as a redirect, so this is
 * Apple's web flow, with a Services ID as the provider's client ID: in the
 * browser on the website, and through the browser sheet in the app (see
 * src/lib/native-oauth.ts).
 *
 * Hidden until NEXT_PUBLIC_APPLE_SIGN_IN=1, which is set once the provider
 * is configured in Neon.
 */

const enabled = process.env.NEXT_PUBLIC_APPLE_SIGN_IN === '1'
const noSubscribe = () => () => {}

export function useAppleSignIn(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => enabled,
    () => false
  )
}

// Apple's own mark, as its guidelines ask for on the button.
function AppleLogo() {
  return (
    <svg aria-hidden viewBox="0 0 17 20" width="14" height="16" fill="currentColor">
      <path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.4-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.8-1.1-2.8-4.1zM11.6 3c.7-.9 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" />
    </svg>
  )
}

export function AppleSignInButton() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function signIn() {
    setBusy(true)
    setError(null)
    try {
      if (isNativeApp()) {
        await startNativeOAuth('apple')
      } else {
        const { error } = await authClient.signIn.social({
          provider: 'apple',
          callbackURL: window.location.href,
        })
        if (error) throw new Error(error.message || 'Apple couldn’t sign you in. Try again.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Apple couldn’t sign you in. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={signIn}
        disabled={busy}
        className="mono-cap"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          fontSize: 10,
          padding: '12px 8px',
          marginBottom: 8,
          border: '1px solid #000',
          color: '#fff',
          background: '#000',
          cursor: busy ? 'wait' : 'pointer',
          fontWeight: 600,
          opacity: busy ? 0.7 : 1,
        }}
      >
        <AppleLogo />
        {busy ? 'ONE MOMENT…' : 'SIGN IN WITH APPLE'}
      </button>
      {error && (
        <div
          role="alert"
          className="mono-cap"
          style={{ color: 'var(--vermilion)', fontSize: 9, margin: '0 0 8px', lineHeight: 1.5 }}
        >
          ! {error}
        </div>
      )}
    </>
  )
}
