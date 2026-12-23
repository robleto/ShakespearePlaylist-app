'use client'

import { useEffect } from 'react'
import { isNativeApp } from '@/lib/native'
import { nativeReturnUrl } from '@/lib/native-oauth'

/*
 * Catches the app's URL scheme when a sign-in finishes in the browser
 * sheet (see src/lib/native-oauth.ts), closes the sheet and loads the
 * verifier in this web view so Neon can issue the session here.
 */
export function NativeOAuthBridge() {
  useEffect(() => {
    if (!isNativeApp()) return
    let remove: (() => void) | undefined
    let cancelled = false
    void (async () => {
      const [{ App }, { Browser }] = await Promise.all([
        import('@capacitor/app'),
        import('@capacitor/browser'),
      ])
      const sub = await App.addListener('appUrlOpen', ({ url }) => {
        const next = nativeReturnUrl(url)
        if (!next) return
        Browser.close().catch(() => {})
        window.location.href = next
      })
      if (cancelled) sub.remove()
      else remove = () => sub.remove()
    })()
    return () => {
      cancelled = true
      remove?.()
    }
  }, [])
  return null
}
