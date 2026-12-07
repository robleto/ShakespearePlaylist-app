import type { Stamp, StampDraft } from '@/types/stamp'
import type { VisitFields } from '@/engine/types'

/**
 * Persistence shape for the passport. Bumped via `v` when the schema
 * changes; readState upgrades older shapes it knows and discards the rest.
 *
 * v1 (Shakespeare only): stamps carried playId and flat theatre fields.
 * v2: stamps carry itemId and a `fields` record the collection defines.
 */
export type PlaybookState = {
  v: 2
  stamps: Stamp[]
  /** Version of the collection's seed.json last merged in; see applySeed. */
  seed?: string
}

export function emptyState(): PlaybookState {
  return { v: 2, stamps: [] }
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

export function upgradeV1Stamp(s: V1Stamp): Stamp {
  const rest: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(s)) if (!CORE_V1_KEYS.has(k)) rest[k] = v
  const stamp: Stamp = {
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

function hasStamps(x: unknown): x is { v: number; stamps: unknown[]; seed?: string } {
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
    if (parsed.v === 2) return parsed as PlaybookState
    if (parsed.v === 1) {
      const state: PlaybookState = {
        v: 2,
        stamps: (parsed.stamps as V1Stamp[]).map(upgradeV1Stamp),
      }
      if (parsed.seed) state.seed = parsed.seed
      return state
    }
  } catch {
    // fall through to empty
  }
  return emptyState()
}

export function writeState(state: PlaybookState): string {
  return JSON.stringify(state)
}

// Mutation helpers — pure, return a new state object

export function addStamp(state: PlaybookState, stamp: Stamp): PlaybookState {
  return { ...state, stamps: [...state.stamps, stamp] }
}

export function updateStamp(
  state: PlaybookState,
  id: string,
  updates: Partial<Stamp>
): PlaybookState {
  return {
    ...state,
    stamps: state.stamps.map((s) => (s.id === id ? { ...s, ...updates } : s)),
  }
}

export function deleteStamp(state: PlaybookState, id: string): PlaybookState {
  return { ...state, stamps: state.stamps.filter((s) => s.id !== id) }
}

export function stampsForItem(state: PlaybookState, itemId: string): Stamp[] {
  return state.stamps
    .filter((s) => s.itemId === itemId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function stampedItemIds(state: PlaybookState): Set<string> {
  return new Set(state.stamps.map((s) => s.itemId))
}

// Seed viewings — a stand-in for accounts. Each seed version merges in
// once: entries whose id is already present are skipped, so edits the
// holder makes in the app survive, and a deleted seed stamp stays
// deleted until the file's version is bumped.

export type SeedViewing = Omit<StampDraft, 'source'> & { id: string }
export type SeedFile = { version: string; viewings: SeedViewing[] }

/** "2019-08" → "2019-08-01T00:00:00.000Z", so seeds sort by when seen. */
function createdAtFor(date: string): string {
  const [y, m = '01', d = '01'] = date.split('-')
  return `${y}-${m}-${d}T00:00:00.000Z`
}

export function applySeed(state: PlaybookState, seed: SeedFile): PlaybookState {
  if (state.seed === seed.version) return state
  const have = new Set(state.stamps.map((s) => s.id))
  const added: Stamp[] = seed.viewings
    .filter((v) => !have.has(v.id))
    .map((v) => ({ ...v, createdAt: createdAtFor(v.date), source: 'manual' }))
  return { ...state, stamps: [...state.stamps, ...added], seed: seed.version }
}
