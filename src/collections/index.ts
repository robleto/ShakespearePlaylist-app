import type { Collection } from '@/engine/types'
import { COLLECTION_IDS, type CollectionId, isCollectionId } from './hosts'
import { shakespeare } from './shakespeare/collection'
import { ballparks } from './ballparks/collection'

/*
 * Every collection this app can serve. Which one a request gets is
 * decided by host (see hosts.ts and src/middleware.ts); pages read it
 * from the [collection] route segment, client components from
 * useCollection().
 */
export const COLLECTIONS: Record<CollectionId, Collection> = { shakespeare, ballparks }

export { COLLECTION_IDS, type CollectionId }

export function getCollection(id: string): Collection | undefined {
  return isCollectionId(id) ? COLLECTIONS[id] : undefined
}
