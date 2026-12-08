import { createNeonAuth, type NeonAuth } from '@neon/auth/next/server'
import { authEnabled } from './enabled'

/*
 * Neon Auth (managed Better Auth). Users and sessions live in Neon; this
 * app proxies the browser's auth calls through /api/auth so the session
 * cookie is first-party. Unset env means accounts are off: the passport
 * still works, stored only in the browser.
 */

let instance: NeonAuth | null | undefined

export function getAuth(): NeonAuth | null {
  if (instance !== undefined) return instance
  instance = authEnabled()
    ? createNeonAuth({
        baseUrl: process.env.NEON_AUTH_BASE_URL!,
        cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
      })
    : null
  return instance
}

export type SessionUser = { id: string; name: string; email: string }

/** The signed-in user for this request, or null. */
export async function currentUser(): Promise<SessionUser | null> {
  const auth = getAuth()
  if (!auth) return null
  const { data } = await auth.getSession()
  const user = data?.user
  return user ? { id: user.id, name: user.name ?? '', email: user.email ?? '' } : null
}
