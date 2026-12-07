import { ITEMS, getItemByPage } from '@/engine/items'

const COVER_HREF = '/'
const ITEM_PREFIX = '/play/'

/**
 * Linear book order: cover → page 1 → page 2 … → last page → cover.
 * Both directions wrap. Used by both book editions, swipe and arrow keys.
 */
export type Location = { kind: 'cover' } | { kind: 'item'; itemId: string }

export function locationFromItemId(id: string | null): Location {
  return id ? { kind: 'item', itemId: id } : { kind: 'cover' }
}

/** The item id a path points at, if it is an item page. */
export function itemIdFromPath(pathname: string | null): string | undefined {
  return pathname?.startsWith(ITEM_PREFIX) ? pathname.slice(ITEM_PREFIX.length) : undefined
}

export function locationFromPath(pathname: string | null): Location {
  return locationFromItemId(itemIdFromPath(pathname) ?? null)
}

/** Position in book order: cover is 0, items are their page number. */
export function locationIndex(loc: Location): number {
  if (loc.kind === 'cover') return 0
  return ITEMS.find((i) => i.id === loc.itemId)?.pageNumber ?? 0
}

export function itemHref(itemId: string): string {
  return `${ITEM_PREFIX}${itemId}`
}

export function locationHref(loc: Location): string {
  return loc.kind === 'cover' ? COVER_HREF : itemHref(loc.itemId)
}

export function nextLocation(current: Location): Location {
  if (current.kind === 'cover') {
    const first = getItemByPage(1)
    return first ? { kind: 'item', itemId: first.id } : current
  }
  const item = ITEMS.find((i) => i.id === current.itemId)
  if (!item) return { kind: 'cover' }
  const next = getItemByPage(item.pageNumber + 1)
  return next ? { kind: 'item', itemId: next.id } : { kind: 'cover' }
}

export function prevLocation(current: Location): Location {
  if (current.kind === 'cover') {
    const last = getItemByPage(ITEMS.length)
    return last ? { kind: 'item', itemId: last.id } : current
  }
  const item = ITEMS.find((i) => i.id === current.itemId)
  if (!item) return { kind: 'cover' }
  if (item.pageNumber === 1) return { kind: 'cover' }
  const prev = getItemByPage(item.pageNumber - 1)
  return prev ? { kind: 'item', itemId: prev.id } : { kind: 'cover' }
}
