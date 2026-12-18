'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { locationFromPath, locationHref, nextLocation, prevLocation } from '@/lib/navigation'
import { useCollection } from '@/collections/context'
import { useBookGo, useBookPath } from '@/hooks/useBookNav'

/**
 * Arrow keys turn the page, in either edition. Mounted once.
 * Also prefetches the pages either side, so a turn's route lands quickly.
 */
export function BookKeys() {
  const collection = useCollection()
  const router = useRouter()
  const go = useBookGo()
  // Where the book is headed, so held or repeated keys keep advancing.
  const path = useBookPath()

  useEffect(() => {
    const current = locationFromPath(collection, path)
    const next = locationHref(collection, nextLocation(collection, current))
    const prev = locationHref(collection, prevLocation(collection, current))
    router.prefetch(next)
    router.prefetch(prev)

    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return
      }
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'ArrowLeft') go(prev)
      else if (e.key === 'ArrowRight') go(next)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [collection, path, router, go])

  return null
}
