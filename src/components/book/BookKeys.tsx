'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { locationFromPath, locationHref, nextLocation, prevLocation } from '@/lib/navigation'

/** Arrow keys turn the page, in either edition. Mounted once. */
export function BookKeys() {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const current = locationFromPath(pathname)
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return
      }
      if (e.key === 'ArrowLeft') router.push(locationHref(prevLocation(current)))
      else if (e.key === 'ArrowRight') router.push(locationHref(nextLocation(current)))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pathname, router])

  return null
}
