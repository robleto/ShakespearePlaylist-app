'use client'

import { useCallback, useSyncExternalStore } from 'react'
import type { Stamp, StampDraft } from '@/types/stamp'
import type { Collection } from '@/engine/types'
import { useCollection } from '@/collections/context'
import {
  type PlaybookState,
  type SeedFile,
  addStamp as addStampPure,
  applySeed,
  deleteStamp as deleteStampPure,
  emptyState,
  readState,
  stampsForItem as stampsForItemPure,
  updateStamp as updateStampPure,
  writeState,
} from '@/lib/playbook-storage'

// One store per collection, shared by every component subscribed via
// usePlaybook. A page only ever serves one collection, so in practice
// there is one.
type Store = {
  snapshot: PlaybookState
  hydrated: boolean
  listeners: Set<() => void>
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => PlaybookState
  /** Replace the state, save it and tell subscribers. */
  commit: (next: PlaybookState) => void
}

// Cached SSR snapshot. Must be a stable reference: useSyncExternalStore
// compares by identity, and a fresh emptyState() each call triggers an
// infinite-render warning.
const SERVER_SNAPSHOT: PlaybookState = emptyState()

function getServerSnapshot(): PlaybookState {
  return SERVER_SNAPSHOT
}

const stores = new Map<string, Store>()

function storeFor(c: Collection): Store {
  const existing = stores.get(c.id)
  if (existing) return existing

  const emit = () => store.listeners.forEach((l) => l())

  const persist = () => {
    if (typeof window === 'undefined') return
    try {
      localStorage.setItem(c.storageKey, writeState(store.snapshot))
    } catch {
      // localStorage may be unavailable (private mode, quota); state is
      // still correct in memory for the session.
    }
  }

  const load = () => {
    if (typeof window === 'undefined' || store.hydrated) return
    let raw: string | null = null
    try {
      raw = localStorage.getItem(c.storageKey)
      store.snapshot = readState(raw)
    } catch {
      store.snapshot = emptyState()
    }
    if (c.seed) store.snapshot = applySeed(store.snapshot, c.seed as SeedFile)
    // Write back when seeding or a schema upgrade changed what's stored.
    if (raw !== null || store.snapshot.stamps.length) {
      if (writeState(store.snapshot) !== raw) persist()
    }
    store.hydrated = true
    emit()
  }

  const store: Store = {
    snapshot: emptyState(),
    hydrated: false,
    listeners: new Set(),
    subscribe(listener) {
      store.listeners.add(listener)
      load()
      return () => {
        store.listeners.delete(listener)
      }
    },
    getSnapshot: () => store.snapshot,
    commit(next) {
      store.snapshot = next
      persist()
      emit()
    },
  }

  // Sync across tabs / windows
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key !== c.storageKey) return
      store.snapshot = readState(e.newValue)
      emit()
    })
  }

  stores.set(c.id, store)
  return store
}

function genId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `stamp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function usePlaybook() {
  const store = storeFor(useCollection())
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot)

  const addStamp = useCallback(
    (draft: StampDraft): Stamp => {
      const stamp: Stamp = {
        ...draft,
        id: genId(),
        createdAt: new Date().toISOString(),
      }
      store.commit(addStampPure(store.snapshot, stamp))
      return stamp
    },
    [store]
  )

  const updateStamp = useCallback(
    (id: string, updates: Partial<Stamp>) => {
      store.commit(updateStampPure(store.snapshot, id, updates))
    },
    [store]
  )

  const deleteStamp = useCallback(
    (id: string) => {
      store.commit(deleteStampPure(store.snapshot, id))
    },
    [store]
  )

  const stampsForItem = useCallback((itemId: string) => stampsForItemPure(state, itemId), [state])

  return {
    /** All persisted stamps. Empty during SSR and the initial client render. */
    stamps: state.stamps,
    /** True after the first load from localStorage. */
    hydrated: store.hydrated,
    stampsForItem,
    addStamp,
    updateStamp,
    deleteStamp,
  }
}
