import { z } from 'zod'
import type { Stamp } from '@/types/stamp'
import type { AccountLink, PlaybookState } from './playbook-storage'
import { emptyState } from './playbook-storage'

/*
 * Local-first sync between a browser's passport and the account's copy.
 *
 * The browser always writes locally first. A sync sends the stamps it has
 * changed (`pending`) and pulls everything the server changed since its
 * cursor. Conflicts resolve per stamp: the later `updatedAt` wins. Deletes
 * travel as tombstones (`deletedAt`) so they reach other devices.
 *
 * The functions here are pure; the network call lives in usePlaybook and
 * the server half in app/api/passport/sync.
 */

const iso = z.string().datetime({ offset: true })

export const wireStamp = z.object({
  id: z.string().min(1).max(100),
  itemId: z.string().min(1).max(100),
  date: z.string().regex(/^(\d{4}(-\d{2}(-\d{2})?)?)?$/),
  fields: z.record(z.string().max(500)),
  notes: z.string().max(5000).optional(),
  source: z.enum(['manual', 'ai-chat']),
  createdAt: iso,
  updatedAt: iso,
  deletedAt: iso.optional(),
})

/** Most stamps one request may carry; the client sends larger sets in batches. */
export const SYNC_BATCH = 200

export const syncRequest = z.object({
  collection: z.string().min(1).max(40),
  /** Server time from the last response; null pulls everything. */
  cursor: iso.nullable(),
  stamps: z.array(wireStamp).max(SYNC_BATCH),
  /** Holder name for a new passport (ignored once one exists) or a rename. */
  holderName: z.string().trim().min(1).max(80).optional(),
})

export type SyncRequest = z.infer<typeof syncRequest>

export type SyncResponse = {
  passport: { holderName: string; issuedAt: string }
  /** Stamps changed on the server since the cursor, tombstones included. */
  stamps: Stamp[]
  cursor: string
}

/** True when `a` is a strictly later edit than `b`. */
export function newer(a: { updatedAt: string }, b: { updatedAt: string }): boolean {
  return Date.parse(a.updatedAt) > Date.parse(b.updatedAt)
}

/**
 * Point this browser's passport at a signed-in user.
 * - Same user: unchanged.
 * - Not linked yet: the stamps made while signed out are imported, so
 *   every live stamp becomes pending and stray tombstones are dropped.
 * - Linked to someone else: their copy is not ours to keep; start empty
 *   and pull this user's passport.
 */
export function linkAccount(
  state: PlaybookState,
  userId: string,
  holderName: string
): PlaybookState {
  if (state.account?.userId === userId) return state
  const account: AccountLink = { userId, cursor: null, holderName, issuedAt: '' }
  if (state.account) return { ...emptyState(), account }
  const stamps = state.stamps.filter((s) => !s.deletedAt)
  return { ...state, stamps, pending: stamps.map((s) => s.id), account }
}

/** Signing out leaves this browser with a blank, unlinked passport. */
export function unlinkAccount(): PlaybookState {
  return emptyState()
}

/** The stamps the next request should carry, oldest edit first. */
export function pendingStamps(state: PlaybookState): Stamp[] {
  const ids = new Set(state.pending)
  return state.stamps
    .filter((s) => ids.has(s.id))
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
}

/**
 * Fold a server response into the local state.
 *
 * `sent` is what the request carried. A sent stamp stops being pending
 * only if it was not edited again while the request was in flight. A
 * server stamp replaces the local one unless the local edit is pending
 * and newer. Tombstones the server has confirmed are dropped.
 */
export function applySync(state: PlaybookState, sent: Stamp[], res: SyncResponse): PlaybookState {
  if (!state.account) return state
  const local = new Map(state.stamps.map((s) => [s.id, s]))

  const confirmed = new Set(
    sent.filter((s) => local.get(s.id)?.updatedAt === s.updatedAt).map((s) => s.id)
  )
  const pending = new Set(state.pending.filter((id) => !confirmed.has(id)))

  for (const remote of res.stamps) {
    const mine = local.get(remote.id)
    if (mine && pending.has(remote.id) && !newer(remote, mine)) continue
    local.set(remote.id, remote)
    pending.delete(remote.id)
  }

  const stamps = Array.from(local.values()).filter((s) => !s.deletedAt || pending.has(s.id))
  return {
    ...state,
    stamps,
    pending: Array.from(pending),
    account: {
      ...state.account,
      cursor: res.cursor,
      holderName: res.passport.holderName,
      issuedAt: res.passport.issuedAt,
    },
  }
}
