'use client'

import { useEffect, useRef, useState } from 'react'
import type { Stamp } from '@/types/stamp'

/**
 * Animate the entrance of a newly-committed stamp exactly once. Diffs the
 * stamp ID set against the previous render; any new ID is returned as the
 * landing ID for the duration of the keyframe animation, then cleared so
 * subsequent renders show the stamp at rest.
 */
export function useStampLanding(stamps: Stamp[]): string | null {
  const [landingId, setLandingId] = useState<string | null>(null)
  const seenIds = useRef<Set<string>>(new Set())
  // Key on the ID set, not the array: the store hands back a fresh array
  // on every render, and re-running would cancel the clear-out timer and
  // leave the landing flag stuck on.
  const idKey = stamps.map((s) => s.id).join('|')
  useEffect(() => {
    const ids = idKey ? idKey.split('|') : []
    let freshId: string | null = null
    for (const id of ids) {
      if (!seenIds.current.has(id)) {
        freshId = id
        break
      }
    }
    seenIds.current = new Set(ids)
    if (freshId) {
      setLandingId(freshId)
      const t = setTimeout(() => setLandingId(null), 360)
      return () => clearTimeout(t)
    }
  }, [idKey])
  return landingId
}
