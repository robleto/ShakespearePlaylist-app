import type { Collection } from '@/engine/types'
import { getItem, getItemByPage, itemsOf } from '@/engine/items'

const COVER_HREF = '/'

/**
 * Linear book order: cover → page 1 → page 2 … → last page → cover.
 * Both directions wrap. Used by both book editions, swipe and arrow keys.
 */
export type Location = { kind: 'cover' } | { kind: 'item'; itemId: string }

export function locationFromItemId(id: string | null): Location {
  return id ? { kind: 'item', itemId: id } : { kind: 'cover' }
}

/** Strip the internal /<collection> prefix, should a rewritten path leak through. */
function publicPath(c: Collection, pathname: string): string {
  const internal = `/${c.id}`
  if (pathname === internal) return '/'
  return pathname.startsWith(`${internal}/`) ? pathname.slice(internal.length) : pathname
}

/** True on the cover. */
export function isCoverPath(c: Collection, pathname: string | null): boolean {
  return publicPath(c, pathname ?? '/') === COVER_HREF
}

/** The item id a path points at, if it is an item page. */
export function itemIdFromPath(c: Collection, pathname: string | null): string | undefined {
  if (!pathname) return undefined
  const prefix = `/${c.itemSegment}/`
  const path = publicPath(c, pathname)
  return path.startsWith(prefix) ? path.slice(prefix.length) : undefined
}

export function locationFromPath(c: Collection, pathname: string | null): Location {
  return locationFromItemId(itemIdFromPath(c, pathname) ?? null)
}

/** Position in book order: cover is 0, items are their page number. */
export function locationIndex(c: Collection, loc: Location): number {
  if (loc.kind === 'cover') return 0
  return getItem(c, loc.itemId)?.pageNumber ?? 0
}

export function itemHref(c: Collection, itemId: string): string {
  return `/${c.itemSegment}/${itemId}`
}

export function locationHref(c: Collection, loc: Location): string {
  return loc.kind === 'cover' ? COVER_HREF : itemHref(c, loc.itemId)
}

export function nextLocation(c: Collection, current: Location): Location {
  if (current.kind === 'cover') {
    const first = getItemByPage(c, 1)
    return first ? { kind: 'item', itemId: first.id } : current
  }
  const item = getItem(c, current.itemId)
  if (!item) return { kind: 'cover' }
  const next = getItemByPage(c, item.pageNumber + 1)
  return next ? { kind: 'item', itemId: next.id } : { kind: 'cover' }
}

export function prevLocation(c: Collection, current: Location): Location {
  if (current.kind === 'cover') {
    const last = getItemByPage(c, itemsOf(c).length)
    return last ? { kind: 'item', itemId: last.id } : current
  }
  const item = getItem(c, current.itemId)
  if (!item) return { kind: 'cover' }
  if (item.pageNumber === 1) return { kind: 'cover' }
  const prev = getItemByPage(c, item.pageNumber - 1)
  return prev ? { kind: 'item', itemId: prev.id } : { kind: 'cover' }
}
