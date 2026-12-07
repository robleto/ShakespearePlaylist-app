'use client'

import { useCallback, useSyncExternalStore } from 'react'
import type { Stamp, StampDraft } from '@/types/stamp'
import type { Collection } from '@/engine/types'
import { useCollection } from '@/collections/context'
import {
  type PlaybookState,
  addStamp as addStampPure,
  deleteStamp as deleteStampPure,
  emptyState,
  liveStamps,
  readState,
  stampsForItem as stampsForItemPure,
  updateStamp as updateStampPure,
  writeState,
} from '@/lib/playbook-storage'
import {
  SYNC_BATCH,
  type SyncRequest,
  type SyncResponse,
  applySync,
  linkAccount,
  pendingStamps,
  unlinkAccount,
} from '@/lib/sync'

/** How a sync attempt ended. 'unauthorized' means the session is gone. */
export type SyncOutcome = 'ok' | 'skipped' | 'unauthorized' | 'failed'

// One store per collection, shared by every component subscribed via
// usePlaybook. A page only ever serves one collection, so in practice
// there is one.
export type PlaybookStore = {
  snapshot: PlaybookState
  /** liveStamps(snapshot), kept as a stable array between commits. */
  live: Stamp[]
  hydrated: boolean
  listeners: Set<() => void>
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => PlaybookState
  /** Replace the state, save it and tell subscribers. */
  commit: (next: PlaybookState) => void
  /** Attach this browser's passport to a signed-in user (see linkAccount). */
  link: (userId: string, holderName: string) => void
  /** Forget the account and its stamps on this browser. */
  unlink: () => void
  /** Push pending changes and pull the server's. Safe to call often. */
  sync: () => Promise<SyncOutcome>
}

// Cached SSR snapshot. Must be a stable reference: useSyncExternalStore
// compares by identity, and a fresh emptyState() each call triggers an
// infinite-render warning.
const SERVER_SNAPSHOT: PlaybookState = emptyState()

function getServerSnapshot(): PlaybookState {
  return SERVER_SNAPSHOT
}

const stores = new Map<string, PlaybookStore>()

export function playbookStore(c: Collection): PlaybookStore {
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

  const set = (next: PlaybookState) => {
    store.snapshot = next
    store.live = liveStamps(next)
  }

  const load = () => {
    if (typeof window === 'undefined' || store.hydrated) return
    let raw: string | null = null
    try {
      raw = localStorage.getItem(c.storageKey)
      set(readState(raw))
    } catch {
      set(emptyState())
    }
    // Write back when a schema upgrade changed what's stored.
    if (raw !== null && writeState(store.snapshot) !== raw) persist()
    store.hydrated = true
    emit()
  }

  let syncing: Promise<SyncOutcome> | null = null
  let again = false

  const syncOnce = async (): Promise<SyncOutcome> => {
    const start = store.snapshot
    if (!start.account) return 'skipped'
    const sent = pendingStamps(start).slice(0, SYNC_BATCH)
    const body: SyncRequest = {
      collection: c.id,
      cursor: start.account.cursor,
      stamps: sent,
      ...(start.account.cursor === null ? { holderName: start.account.holderName } : {}),
    }
    let res: Response
    try {
      res = await fetch('/api/passport/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    } catch {
      return 'failed'
    }
    if (res.status === 401) return 'unauthorized'
    if (!res.ok) return 'failed'
    const data = (await res.json()) as SyncResponse
    // Signed out or switched user while the request was out: drop it.
    if (store.snapshot.account?.userId !== start.account.userId) return 'skipped'
    store.commit(applySync(store.snapshot, sent, data))
    if (store.snapshot.pending.length && sent.length === SYNC_BATCH) again = true
    return 'ok'
  }

  const store: PlaybookStore = {
    snapshot: emptyState(),
    live: [],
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
      set(next)
      persist()
      emit()
    },
    link(userId, holderName) {
      load()
      const next = linkAccount(store.snapshot, userId, holderName)
      if (next !== store.snapshot) store.commit(next)
    },
    unlink() {
      load()
      if (store.snapshot.account || store.snapshot.stamps.length) store.commit(unlinkAccount())
    },
    sync() {
      // One request at a time; a call during a sync runs once more after it.
      if (syncing) {
        again = true
        return syncing
      }
      syncing = (async () => {
        let outcome: SyncOutcome
        do {
          again = false
          outcome = await syncOnce()
        } while (again && outcome === 'ok')
        syncing = null
        return outcome
      })()
      return syncing
    },
  }

  // Sync across tabs / windows
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key !== c.storageKey) return
      set(readState(e.newValue))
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
  const store = playbookStore(useCollection())
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot)
  const stamps = state === store.snapshot ? store.live : liveStamps(state)

  const addStamp = useCallback(
    (draft: StampDraft): Stamp => {
      const now = new Date().toISOString()
      const stamp: Stamp = { ...draft, id: genId(), createdAt: now, updatedAt: now }
      store.commit(addStampPure(store.snapshot, stamp))
      return stamp
    },
    [store]
  )

  const updateStamp = useCallback(
    (id: string, updates: Partial<StampDraft>) => {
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
    /** Stamps in the book (deleted ones excluded). Empty during SSR and the first client render. */
    stamps,
    /** True after the first load from localStorage. */
    hydrated: store.hydrated,
    /** The account this passport syncs with, if any. */
    account: state.account ?? null,
    /** Changes not yet saved to the account. */
    unsaved: state.account ? state.pending.length : 0,
    stampsForItem,
    addStamp,
    updateStamp,
    deleteStamp,
  }
}
