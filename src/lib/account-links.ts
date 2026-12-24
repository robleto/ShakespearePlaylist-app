'use client'

/*
 * More ways into the same account: link Apple or Google to an account
 * made with email and password, so either one opens the same passport.
 *
 * Neon only links to an account whose email is verified, so an
 * unverified holder confirms their email with a six-digit code first.
 * The provider's page is a full redirect on the web and the browser sheet
 * in the app (src/lib/native-oauth.ts); either way the browser comes back
 * to the page linking started on, with `?error=` if it failed. A flag in
 * sessionStorage reopens the account sheet there to show the outcome.
 */

import { isNativeApp } from './native'
import { startNativeOAuth, type SocialProvider } from './native-oauth'

const PENDING_KEY = 'account-link-pending'

export type LinkResult = { provider: SocialProvider; error: string | null }

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(`/api/auth/${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const code = typeof data.code === 'string' ? data.code : ''
    if (code === 'INVALID_OTP') throw new Error('That code is not right. Check it and try again.')
    if (code === 'OTP_EXPIRED') throw new Error('That code has expired. Send a new one.')
    if (code === 'TOO_MANY_ATTEMPTS') throw new Error('Too many tries. Send a new code.')
    throw new Error(typeof data.message === 'string' ? data.message : 'Something went wrong.')
  }
  return data
}

/** The providers already on the signed-in account: 'credential', 'apple', 'google'. */
export async function linkedProviders(): Promise<string[]> {
  const res = await fetch('/api/auth/list-accounts', { credentials: 'same-origin' })
  if (!res.ok) return []
  const rows = (await res.json().catch(() => [])) as { providerId?: string }[]
  return Array.isArray(rows) ? rows.map((r) => r.providerId ?? '').filter(Boolean) : []
}

export async function sendEmailCode(email: string): Promise<void> {
  await post('email-otp/send-verification-otp', { email, type: 'email-verification' })
}

/** Verify the email, then refresh the session so it knows. */
export async function confirmEmailCode(email: string, otp: string): Promise<void> {
  await post('email-otp/verify-email', { email, otp: otp.trim() })
  await fetch('/api/auth/get-session?disableCookieCache=true', { credentials: 'same-origin' })
}

export async function startLink(provider: SocialProvider): Promise<void> {
  sessionStorage.setItem(PENDING_KEY, provider)
  try {
    if (isNativeApp()) {
      await startNativeOAuth(provider, 'link')
      return
    }
    const here = window.location.href
    const data = await post('link-social', { provider, callbackURL: here, errorCallbackURL: here })
    if (typeof data.url !== 'string') throw new Error('Could not start linking.')
    window.location.href = data.url
  } catch (e) {
    sessionStorage.removeItem(PENDING_KEY)
    throw e
  }
}

/** Is a link coming back on this page load? Doesn't consume it. */
export function linkReturning(): boolean {
  return typeof window !== 'undefined' && !!sessionStorage.getItem(PENDING_KEY)
}

/** The outcome of a link that just came back, once; clears `?error=` from the URL. */
export function takeLinkResult(): LinkResult | null {
  const provider = sessionStorage.getItem(PENDING_KEY) as SocialProvider | null
  if (!provider) return null
  sessionStorage.removeItem(PENDING_KEY)
  const url = new URL(window.location.href)
  const error = url.searchParams.get('error')
  if (error) {
    url.searchParams.delete('error')
    url.searchParams.delete('error_description')
    window.history.replaceState(null, '', url.toString())
  }
  return { provider, error: error ? linkErrorMessage(provider, error) : null }
}

export function providerLabel(provider: string): string {
  return provider === 'apple' ? 'Apple' : provider === 'google' ? 'Google' : 'Email'
}

function linkErrorMessage(provider: SocialProvider, code: string): string {
  const name = providerLabel(provider)
  const c = code.toLowerCase()
  if (c.includes('email_doesn') || c.includes('email_not_match') || c.includes('different')) {
    return `That ${name} account uses a different email. Link it with the same email as this passport (with Apple, choose "Share My Email").`
  }
  if (c.includes('already') || c.includes('linked_to_another') || c.includes('in_use')) {
    return `That ${name} account already opens a different passport. Sign in with it there and delete that passport first, or use another ${name} account.`
  }
  if (c.includes('access_denied') || c.includes('cancel')) return `${name} linking was cancelled.`
  return `${name} couldn’t be linked (${code}). Try again.`
}
