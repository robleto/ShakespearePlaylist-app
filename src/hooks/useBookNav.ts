'use client'

import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useCollection } from '@/collections/context'
import { locationFromPath, locationHref } from '@/lib/navigation'

/*
 * Optimistic page turns.
 *
 * The route is still the source of truth, but router.push only changes
 * usePathname once the server has answered, which is 100–800ms on a
 * phone. Waiting for it left a tap with no response, and a second tap
 * then turned two pages. So a turn requested here is recorded at once
 * as the book's pending path: both editions start the leaf now, and the
 * route catches up behind it.
 *
 * The pending path is cleared when the route arrives at it, on
 * back/forward (popstate), or after a timeout should the push never
 * land. While it is set, intermediate routes from rapid taps are
 * ignored, so the book never turns back to a page it has already left.
 */

let pending: string | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function setPending(href: string | null) {
  pending = href
  clearTimeout(timer)
  if (href) timer = setTimeout(() => setPending(null), 5000)
  listeners.forEach((l) => l())
}
function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
const getPending = () => pending
const getServerPending = () => null

/** The path the book shows or is turning to: pending first, else the route. */
export function useBookPath(): string {
  const collection = useCollection()
  const pathname = usePathname() ?? '/'
  const current = useSyncExternalStore(subscribe, getPending, getServerPending)
  const routeHref = locationHref(collection, locationFromPath(collection, pathname))

  useEffect(() => {
    if (pending && pending === routeHref) setPending(null)
  }, [routeHref])

  useEffect(() => {
    const onPop = () => setPending(null)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  return current ?? routeHref
}

/** Turn the book to href now; the route follows. */
export function useBookGo(): (href: string) => void {
  const router = useRouter()
  return useCallback(
    (href: string) => {
      setPending(href)
      router.push(href)
    },
    [router]
  )
}
