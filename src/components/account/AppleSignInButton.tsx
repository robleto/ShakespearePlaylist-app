'use client'

import { useState, useSyncExternalStore } from 'react'
import { Capacitor } from '@capacitor/core'
import { authClient } from '@/lib/auth/client'

/*
 * Sign in with Apple, in the iPhone app only. App Store guideline 4.8
 * requires it there because the site offers Google; the website keeps
 * Google and email.
 *
 * The native sheet (Face ID, "Hide My Email") returns an identity token
 * whose audience is the app's bundle ID. Neon Auth's Apple provider is
 * set up with that bundle ID as its client ID, so it verifies the token
 * itself and issues the session: no web redirect, no custom URL scheme.
 *
 * Hidden until NEXT_PUBLIC_APPLE_SIGN_IN=1, which is set once the provider
 * exists in Neon, and in app builds that predate the plugin.
 */

const BUNDLE_ID = 'com.shakespeareplaylist.app'

const noSubscribe = () => () => {}
function available() {
  return (
    process.env.NEXT_PUBLIC_APPLE_SIGN_IN === '1' &&
    Capacitor.isNativePlatform() &&
    Capacitor.isPluginAvailable('SignInWithApple')
  )
}

function randomNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

// Apple's own mark, as its guidelines ask for on the button.
function AppleLogo() {
  return (
    <svg aria-hidden viewBox="0 0 17 20" width="14" height="16" fill="currentColor">
      <path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.4-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.8-1.1-2.8-4.1zM11.6 3c.7-.9 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" />
    </svg>
  )
}

export function useAppleSignIn(): boolean {
  // Known only in the app; the server render shows nothing.
  return useSyncExternalStore(noSubscribe, available, () => false)
}

export function AppleSignInButton({ onSignedIn }: { onSignedIn: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function signIn() {
    setBusy(true)
    setError(null)
    try {
      const { SignInWithApple } = await import('@capacitor-community/apple-sign-in')
      const nonce = randomNonce()
      const { response } = await SignInWithApple.authorize({
        clientId: BUNDLE_ID,
        redirectURI: window.location.origin,
        scopes: 'email name',
        nonce,
      })
      const { error } = await authClient.signIn.social({
        provider: 'apple',
        idToken: {
          token: response.identityToken,
          nonce,
          // Apple sends the name only on the very first sign-in.
          user:
            response.givenName || response.familyName
              ? {
                  name: {
                    firstName: response.givenName ?? undefined,
                    lastName: response.familyName ?? undefined,
                  },
                }
              : undefined,
        },
      })
      if (error) throw new Error(error.message || 'Apple couldn’t sign you in. Try again.')
      onSignedIn()
    } catch (e) {
      // Closing Apple's sheet isn't an error worth showing.
      const message = e instanceof Error ? e.message : ''
      if (!/cancel|1001/i.test(message)) {
        setError(message || 'Apple couldn’t sign you in. Try again.')
      }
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
          style={{ color: 'var(--vermilion)', fontSize: 9, margin: '8px 0 0', lineHeight: 1.5 }}
        >
          ! {error}
        </div>
      )}
    </>
  )
}
