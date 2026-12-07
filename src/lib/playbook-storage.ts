import type { Stamp } from '@/types/stamp'
import type { VisitFields } from '@/engine/types'

/**
 * Persistence shape for the passport, one per collection in localStorage.
 * Bumped via `v` when the schema changes; readState upgrades older shapes
 * it knows and discards the rest.
 *
 * v1 (Shakespeare only): stamps carried playId and flat theatre fields.
 * v2: stamps carry itemId and a `fields` record the collection defines.
 * v3: stamps carry updatedAt (and deletedAt while a delete is unsynced);
 *     the state remembers the account it syncs with and what is unsent.
 */
export type PlaybookState = {
  v: 3
  /** Every stamp, including deleted ones the server has not heard about. */
  stamps: Stamp[]
  /** Ids changed here and not yet confirmed by the server. */
  pending: string[]
  /** Set once this browser's passport is linked to a signed-in account. */
  account?: AccountLink
}

export type AccountLink = {
  userId: string
  /** Server time of the last pull; null before the first sync. */
  cursor: string | null
  holderName: string
  /** ISO date the passport was issued (first sync). Empty until known. */
  issuedAt: string
}

export function emptyState(): PlaybookState {
  return { v: 3, stamps: [], pending: [] }
}

/** Keys every stamp has; anything else on a v1 stamp was a visit field. */
const CORE_V1_KEYS = new Set(['id', 'playId', 'date', 'notes', 'createdAt', 'source'])

/** Keep only non-empty string values, trimmed. */
export function cleanFields(raw: Record<string, unknown>): VisitFields {
  const out: VisitFields = {}
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' && v.trim()) out[k] = v.trim()
  }
  return out
}

type V1Stamp = Record<string, unknown> & {
  id: string
  playId: string
  date?: string
  notes?: string
  createdAt: string
  source: Stamp['source']
}

type V2Stamp = Omit<Stamp, 'updatedAt' | 'deletedAt'>

export function upgradeV1Stamp(s: V1Stamp): V2Stamp {
  const rest: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(s)) if (!CORE_V1_KEYS.has(k)) rest[k] = v
  const stamp: V2Stamp = {
    id: s.id,
    itemId: s.playId,
    date: s.date ?? '',
    fields: cleanFields(rest),
    createdAt: s.createdAt,
    source: s.source,
  }
  if (s.notes) stamp.notes = s.notes
  return stamp
}

/**
 * Before accounts, every browser was given the site owner's viewings from
 * a seed file (ids "seed-…"). Those belong to one account now, so they
 * leave local storage rather than being imported into whoever signs in.
 */
export function isSeedStamp(s: { id: string }): boolean {
  return s.id.startsWith('seed-')
}

function upgradeV2Stamps(stamps: V2Stamp[]): Stamp[] {
  return stamps.filter((s) => !isSeedStamp(s)).map((s) => ({ ...s, updatedAt: s.createdAt }))
}

function hasStamps(x: unknown): x is { v: number; stamps: unknown[] } {
  return (
    !!x &&
    typeof x === 'object' &&
    'v' in x &&
    'stamps' in x &&
    Array.isArray((x as { stamps: unknown }).stamps)
  )
}

export function readState(raw: string | null): PlaybookState {
  if (!raw) return emptyState()
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!hasStamps(parsed)) return emptyState()
    if (parsed.v === 3) {
      const s = parsed as PlaybookState
      return { ...s, pending: Array.isArray(s.pending) ? s.pending : [] }
    }
    if (parsed.v === 2) {
      return { ...emptyState(), stamps: upgradeV2Stamps(parsed.stamps as V2Stamp[]) }
    }
    if (parsed.v === 1) {
      const v2 = (parsed.stamps as V1Stamp[]).map(upgradeV1Stamp)
      return { ...emptyState(), stamps: upgradeV2Stamps(v2) }
    }
  } catch {
    // fall through to empty
  }
  return emptyState()
}

export function writeState(state: PlaybookState): string {
  return JSON.stringify(state)
}

// Mutation helpers — pure, return a new state object. Each marks the
// stamp pending so the next sync sends it.

function withPending(pending: string[], id: string): string[] {
  return pending.includes(id) ? pending : [...pending, id]
}

export function addStamp(state: PlaybookState, stamp: Stamp): PlaybookState {
  return {
    ...state,
    stamps: [...state.stamps, stamp],
    pending: withPending(state.pending, stamp.id),
  }
}

export function updateStamp(
  state: PlaybookState,
  id: string,
  updates: Partial<Stamp>,
  now: string = new Date().toISOString()
): PlaybookState {
  if (!state.stamps.some((s) => s.id === id)) return state
  return {
    ...state,
    stamps: state.stamps.map((s) => (s.id === id ? { ...s, ...updates, id, updatedAt: now } : s)),
    pending: withPending(state.pending, id),
  }
}

/**
 * Signed out, a delete is final. Linked to an account, the stamp stays as
 * a tombstone until the server confirms it, so other devices drop it too.
 */
export function deleteStamp(
  state: PlaybookState,
  id: string,
  now: string = new Date().toISOString()
): PlaybookState {
  if (!state.account) {
    return {
      ...state,
      stamps: state.stamps.filter((s) => s.id !== id),
      pending: state.pending.filter((p) => p !== id),
    }
  }
  return updateStamp(state, id, { deletedAt: now }, now)
}

/** Stamps the book shows: everything not deleted. */
export function liveStamps(state: PlaybookState): Stamp[] {
  return state.stamps.filter((s) => !s.deletedAt)
}

export function stampsForItem(state: PlaybookState, itemId: string): Stamp[] {
  return liveStamps(state)
    .filter((s) => s.itemId === itemId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function stampedItemIds(state: PlaybookState): Set<string> {
  return new Set(liveStamps(state).map((s) => s.itemId))
}
