/*
 * Which collection a request is for, decided from its host.
 * Kept free of item data and React so middleware (edge runtime) can
 * import it cheaply. src/collections/index.ts holds the packs themselves.
 */

export const COLLECTION_IDS = ['shakespeare', 'ballparks'] as const
export type CollectionId = (typeof COLLECTION_IDS)[number]

/** Production hostnames, per collection. Add a domain here when one is pointed at the site. */
const HOSTS: Record<CollectionId, string[]> = {
  shakespeare: [],
  ballparks: [],
}

export function isCollectionId(id: string | null | undefined): id is CollectionId {
  return !!id && (COLLECTION_IDS as readonly string[]).includes(id)
}

/** The collection served when a host matches nothing (env DEFAULT_COLLECTION, else shakespeare). */
export function defaultCollectionId(): CollectionId {
  const env = process.env.DEFAULT_COLLECTION
  return isCollectionId(env) ? env : 'shakespeare'
}

/**
 * Host → collection. A listed domain wins; otherwise a leading label that
 * names a collection (ballparks.localhost, ballparks.example.com) picks it;
 * otherwise the default.
 */
export function collectionIdForHost(host: string | null | undefined): CollectionId {
  const name = (host ?? '').toLowerCase().split(':')[0]
  for (const id of COLLECTION_IDS) {
    if (HOSTS[id].some((h) => name === h || name === `www.${h}`)) return id
  }
  const label = name.split('.')[0]
  return isCollectionId(label) ? label : defaultCollectionId()
}
