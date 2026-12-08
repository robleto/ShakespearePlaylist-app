'use client'

import { createContext, useContext } from 'react'
import type { Collection } from '@/engine/types'
import { COLLECTIONS, type CollectionId } from '.'

/* Collections carry functions and components, so the server passes only
 * the id across the boundary and the client looks the pack up itself. */
const CollectionContext = createContext<CollectionId | null>(null)

export function CollectionProvider({
  id,
  children,
}: {
  id: CollectionId
  children: React.ReactNode
}) {
  return <CollectionContext.Provider value={id}>{children}</CollectionContext.Provider>
}

export function useCollection(): Collection {
  const id = useContext(CollectionContext)
  if (!id) throw new Error('useCollection outside CollectionProvider')
  return COLLECTIONS[id]
}
