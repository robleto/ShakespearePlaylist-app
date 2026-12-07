'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { locationFromPath, locationHref, nextLocation, prevLocation } from '@/lib/navigation'
import { useCollection } from '@/collections/context'

/** Arrow keys turn the page, in either edition. Mounted once. */
export function BookKeys() {
  const collection = useCollection()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const current = locationFromPath(collection, pathname)
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return
      }
      if (e.key === 'ArrowLeft')
        router.push(locationHref(collection, prevLocation(collection, current)))
      else if (e.key === 'ArrowRight')
        router.push(locationHref(collection, nextLocation(collection, current)))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [collection, pathname, router])

  return null
}
