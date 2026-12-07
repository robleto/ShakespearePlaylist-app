import { describe, expect, it } from 'vitest'
import { emptyState, type PlaybookState } from './playbook-storage'
import { applySync, linkAccount, pendingStamps, syncRequest, type SyncResponse } from './sync'
import type { Stamp } from '@/types/stamp'

const T = (n: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString()

const stamp = (id: string, updatedAt: string, extra: Partial<Stamp> = {}): Stamp => ({
  id,
  itemId: 'hamlet',
  date: '2026',
  fields: {},
  createdAt: T(0),
  updatedAt,
  source: 'manual',
  ...extra,
})

const account = { userId: 'u1', cursor: T(0), holderName: 'Ada', issuedAt: T(0) }

const linked = (stamps: Stamp[], pending: string[] = []): PlaybookState => ({
  v: 3,
  stamps,
  pending,
  account,
})

const response = (stamps: Stamp[]): SyncResponse => ({
  passport: { holderName: 'Ada L.', issuedAt: T(0) },
  stamps,
  cursor: T(99),
})

describe('linkAccount', () => {
  it('imports signed-out stamps: all become pending, tombstones dropped', () => {
    const s = {
      ...emptyState(),
      stamps: [stamp('a', T(1)), stamp('b', T(1), { deletedAt: T(2) })],
    }
    const next = linkAccount(s, 'u1', 'Ada')
    expect(next.stamps.map((x) => x.id)).toEqual(['a'])
    expect(next.pending).toEqual(['a'])
    expect(next.account).toEqual({ userId: 'u1', cursor: null, holderName: 'Ada', issuedAt: '' })
  })

  it('is a no-op for the user already linked', () => {
    const s = linked([stamp('a', T(1))])
    expect(linkAccount(s, 'u1', 'Ada')).toBe(s)
  })

  it("starts empty for a different user rather than taking the last user's stamps", () => {
    const next = linkAccount(linked([stamp('a', T(1))], ['a']), 'u2', 'Bea')
    expect(next.stamps).toEqual([])
    expect(next.pending).toEqual([])
    expect(next.account?.userId).toBe('u2')
  })
})

describe('pendingStamps', () => {
  it('returns pending stamps, oldest edit first', () => {
    const s = linked([stamp('a', T(5)), stamp('b', T(3)), stamp('c', T(1))], ['a', 'b'])
    expect(pendingStamps(s).map((x) => x.id)).toEqual(['b', 'a'])
  })
})

describe('applySync', () => {
  it('confirms sent stamps and takes the server cursor and passport', () => {
    const a = stamp('a', T(1))
    const next = applySync(linked([a], ['a']), [a], response([a]))
    expect(next.pending).toEqual([])
    expect(next.account).toEqual({
      ...account,
      cursor: T(99),
      holderName: 'Ada L.',
      issuedAt: T(0),
    })
  })

  it('keeps a stamp pending when it was edited again while the request was out', () => {
    const sent = stamp('a', T(1))
    const now = stamp('a', T(2), { date: '2025' })
    const next = applySync(linked([now], ['a']), [sent], response([sent]))
    expect(next.pending).toEqual(['a'])
    expect(next.stamps).toEqual([now])
  })

  it('takes a newer server edit over a pending local one', () => {
    const mine = stamp('a', T(1), { date: '2024' })
    const theirs = stamp('a', T(3), { date: '2023' })
    const next = applySync(linked([mine], ['a']), [], response([theirs]))
    expect(next.stamps).toEqual([theirs])
    expect(next.pending).toEqual([])
  })

  it('keeps a newer pending local edit over an older server copy', () => {
    const mine = stamp('a', T(3), { date: '2024' })
    const theirs = stamp('a', T(1), { date: '2023' })
    const next = applySync(linked([mine], ['a']), [], response([theirs]))
    expect(next.stamps).toEqual([mine])
    expect(next.pending).toEqual(['a'])
  })

  it('adds stamps from other devices and removes ones they deleted', () => {
    const kept = stamp('a', T(1))
    const gone = stamp('b', T(1))
    const next = applySync(
      linked([kept, gone]),
      [],
      response([stamp('b', T(4), { deletedAt: T(4) }), stamp('c', T(4))])
    )
    expect(next.stamps.map((x) => x.id).sort()).toEqual(['a', 'c'])
  })

  it('drops a local tombstone once the server confirms it', () => {
    const tomb = stamp('a', T(2), { deletedAt: T(2) })
    const next = applySync(linked([tomb], ['a']), [tomb], response([tomb]))
    expect(next.stamps).toEqual([])
    expect(next.pending).toEqual([])
  })

  it('ignores a response once the passport is unlinked', () => {
    const s = emptyState()
    expect(applySync(s, [], response([stamp('a', T(1))]))).toBe(s)
  })
})

describe('syncRequest', () => {
  it('accepts a stamp as the browser stores it', () => {
    const body = { collection: 'shakespeare', cursor: null, stamps: [stamp('a', T(1))] }
    expect(syncRequest.safeParse(body).success).toBe(true)
  })

  it('rejects malformed dates', () => {
    const body = {
      collection: 'shakespeare',
      cursor: null,
      stamps: [stamp('a', T(1), { date: 'last spring' })],
    }
    expect(syncRequest.safeParse(body).success).toBe(false)
  })
})
