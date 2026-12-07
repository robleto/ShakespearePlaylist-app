import { describe, expect, it } from 'vitest'
import {
  addStamp,
  deleteStamp,
  emptyState,
  liveStamps,
  readState,
  stampedItemIds,
  stampsForItem,
  updateStamp,
  writeState,
  type PlaybookState,
} from './playbook-storage'
import type { Stamp } from '@/types/stamp'

const sampleStamp: Stamp = {
  id: 'stamp-1',
  itemId: 'hamlet',
  date: '2024-03-14',
  fields: {
    productionCompany: 'Royal Shakespeare Co.',
    venue: 'Barbican',
    city: 'London',
    director: 'Robert Icke',
  },
  createdAt: '2024-03-15T10:00:00.000Z',
  updatedAt: '2024-03-15T10:00:00.000Z',
  source: 'manual',
}

const state = (stamps: Stamp[], extra: Partial<PlaybookState> = {}): PlaybookState => ({
  ...emptyState(),
  stamps,
  ...extra,
})

const linked = { userId: 'u1', cursor: null, holderName: 'Ada', issuedAt: '' }

describe('playbook-storage', () => {
  describe('readState', () => {
    it('returns empty state when raw is null', () => {
      expect(readState(null)).toEqual(emptyState())
    })

    it('returns empty state for invalid JSON', () => {
      expect(readState('not json {{{')).toEqual(emptyState())
    })

    it('returns empty state for shape with wrong version', () => {
      expect(readState(JSON.stringify({ v: 99, stamps: [] }))).toEqual(emptyState())
    })

    it('returns empty state when stamps is missing', () => {
      expect(readState(JSON.stringify({ v: 2 }))).toEqual(emptyState())
    })

    it('upgrades a v1 state: playId → itemId, flat theatre fields → fields', () => {
      const v1 = {
        v: 1,
        seed: '2026-12-05',
        stamps: [
          {
            id: 'old',
            playId: 'hamlet',
            date: '2019-08',
            productionCompany: 'RSC',
            venue: 'Barbican',
            city: '',
            leadActor: 'David Tennant',
            notes: 'Gallery',
            createdAt: '2019-08-01T00:00:00.000Z',
            source: 'manual',
          },
        ],
      }
      expect(readState(JSON.stringify(v1))).toEqual({
        v: 3,
        pending: [],
        stamps: [
          {
            id: 'old',
            itemId: 'hamlet',
            date: '2019-08',
            fields: { productionCompany: 'RSC', venue: 'Barbican', leadActor: 'David Tennant' },
            notes: 'Gallery',
            createdAt: '2019-08-01T00:00:00.000Z',
            updatedAt: '2019-08-01T00:00:00.000Z',
            source: 'manual',
          },
        ],
      })
    })

    it('upgrades v2: adds updatedAt and drops the old seeded stamps', () => {
      const v2Stamp: Partial<Stamp> = { ...sampleStamp }
      delete v2Stamp.updatedAt
      const v2 = {
        v: 2,
        seed: '2026-12-05',
        stamps: [v2Stamp, { ...v2Stamp, id: 'seed-hamlet-2019' }],
      }
      expect(readState(JSON.stringify(v2))).toEqual(state([sampleStamp]))
    })

    it('round-trips a v3 state', () => {
      const s = state([sampleStamp], { pending: ['stamp-1'], account: linked })
      expect(readState(writeState(s))).toEqual(s)
    })
  })

  describe('addStamp', () => {
    it('appends the stamp and marks it pending', () => {
      const next = addStamp(emptyState(), sampleStamp)
      expect(next.stamps).toEqual([sampleStamp])
      expect(next.pending).toEqual(['stamp-1'])
    })

    it('does not mutate the input state', () => {
      const before = emptyState()
      addStamp(before, sampleStamp)
      expect(before.stamps).toHaveLength(0)
    })
  })

  describe('updateStamp', () => {
    it('updates the matching stamp only, bumping updatedAt and marking it pending', () => {
      const s = state([sampleStamp, { ...sampleStamp, id: 'stamp-2', itemId: 'macbeth' }])
      const next = updateStamp(s, 'stamp-1', { date: '2025' }, '2025-01-01T00:00:00.000Z')
      expect(next.stamps[0].date).toBe('2025')
      expect(next.stamps[0].updatedAt).toBe('2025-01-01T00:00:00.000Z')
      expect(next.stamps[1]).toBe(s.stamps[1])
      expect(next.pending).toEqual(['stamp-1'])
    })

    it('is a no-op when id does not match', () => {
      const s = state([sampleStamp])
      expect(updateStamp(s, 'unknown', { date: '2025' })).toBe(s)
    })
  })

  describe('deleteStamp', () => {
    it('signed out, removes the stamp outright', () => {
      const s = state([sampleStamp], { pending: ['stamp-1'] })
      const next = deleteStamp(s, 'stamp-1')
      expect(next.stamps).toHaveLength(0)
      expect(next.pending).toEqual([])
    })

    it('linked to an account, leaves a pending tombstone the book hides', () => {
      const s = state([sampleStamp], { account: linked })
      const next = deleteStamp(s, 'stamp-1', '2025-01-01T00:00:00.000Z')
      expect(next.stamps[0].deletedAt).toBe('2025-01-01T00:00:00.000Z')
      expect(next.pending).toEqual(['stamp-1'])
      expect(liveStamps(next)).toEqual([])
      expect(stampsForItem(next, 'hamlet')).toEqual([])
    })
  })

  describe('stampsForItem', () => {
    it('filters by itemId and sorts by createdAt asc', () => {
      const s = state([
        { ...sampleStamp, id: 'b', createdAt: '2024-04-01T00:00:00.000Z' },
        { ...sampleStamp, id: 'a', createdAt: '2024-03-01T00:00:00.000Z' },
        { ...sampleStamp, id: 'c', itemId: 'macbeth', createdAt: '2024-03-15T00:00:00.000Z' },
      ])
      expect(stampsForItem(s, 'hamlet').map((x) => x.id)).toEqual(['a', 'b'])
    })
  })

  describe('stampedItemIds', () => {
    it('returns the unique set of items with at least one live stamp', () => {
      const s = state([
        { ...sampleStamp, id: '1', itemId: 'hamlet' },
        { ...sampleStamp, id: '2', itemId: 'hamlet' },
        { ...sampleStamp, id: '3', itemId: 'macbeth' },
        { ...sampleStamp, id: '4', itemId: 'lear', deletedAt: '2025-01-01T00:00:00.000Z' },
      ])
      expect(stampedItemIds(s)).toEqual(new Set(['hamlet', 'macbeth']))
    })
  })
})
