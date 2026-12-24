'use client'

/*
 * Social sign-in (Apple, Google) inside the iPhone app.
 *
 * Google refuses OAuth in an app's embedded web view, and Neon's hosted
 * auth ignores native ID tokens, so the provider's page runs in the system
 * browser sheet instead. That sheet has its own cookies, so the steps are:
 *
 *  1. start sign-in here, in the app's web view, which sets Neon's
 *     session-challenge cookie on shakespeareplaylist.com;
 *  2. open the provider page in the browser sheet;
 *  3. Neon returns the sheet to /auth/app-return?neon_auth_session_verifier=…,
 *     which bounces to the app's URL scheme;
 *  4. NativeOAuthBridge closes the sheet and loads the verifier in the web
 *     view, where the challenge cookie is waiting, and Neon issues the
 *     session.
 * Same approach as Reawarding's NativeOAuthBridge.
 */

import { APP_RETURN_PATH, APP_SCHEME } from './native-scheme'

const RETURN_TO_KEY = 'native-oauth-return-to'

export type SocialProvider = 'apple' | 'google'

/**
 * `link` adds the provider to the signed-in account (src/lib/account-links.ts)
 * instead of signing in; it comes back through the same sheet and scheme.
 */
export async function startNativeOAuth(
  provider: SocialProvider,
  mode: 'sign-in' | 'link' = 'sign-in'
): Promise<void> {
  sessionStorage.setItem(RETURN_TO_KEY, window.location.pathname)
  const back = `${window.location.origin}${APP_RETURN_PATH}`
  const res = await fetch(mode === 'link' ? '/api/auth/link-social' : '/api/auth/sign-in/social', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ provider, callbackURL: back, errorCallbackURL: back }),
  })
  const body = (await res.json().catch(() => ({}))) as { url?: string; message?: string }
  if (!res.ok || !body.url) throw new Error(body.message || 'Could not start sign-in.')
  const { Browser } = await import('@capacitor/browser')
  await Browser.open({ url: body.url, presentationStyle: 'popover' })
}

/** Where to land after the verifier comes back: the page sign-in started on. */
export function nativeReturnUrl(appUrl: string): string | null {
  if (!appUrl.startsWith(`${APP_SCHEME}://`)) return null
  const query = appUrl.includes('?') ? appUrl.slice(appUrl.indexOf('?')) : ''
  const back = sessionStorage.getItem(RETURN_TO_KEY) || '/'
  sessionStorage.removeItem(RETURN_TO_KEY)
  return `${window.location.origin}${back.startsWith('/') ? back : '/'}${query}`
}
