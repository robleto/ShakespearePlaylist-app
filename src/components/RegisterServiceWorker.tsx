'use client'

import { useEffect } from 'react'

/* Installs /sw.js in production builds; in dev it would cache stale chunks. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Not installable without it, but the site works the same.
    })
  }, [])
  return null
}
