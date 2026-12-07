import { describe, expect, it } from 'vitest'
import {
  addStamp,
  deleteStamp,
  emptyState,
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
  source: 'manual',
}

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
        v: 2,
        seed: '2026-12-05',
        stamps: [
          {
            id: 'old',
            itemId: 'hamlet',
            date: '2019-08',
            fields: { productionCompany: 'RSC', venue: 'Barbican', leadActor: 'David Tennant' },
            notes: 'Gallery',
            createdAt: '2019-08-01T00:00:00.000Z',
            source: 'manual',
          },
        ],
      })
    })

    it('round-trips a valid v2 state', () => {
      const state: PlaybookState = { v: 2, stamps: [sampleStamp] }
      const round = readState(writeState(state))
      expect(round).toEqual(state)
    })
  })

  describe('addStamp', () => {
    it('appends a stamp to the array', () => {
      const next = addStamp(emptyState(), sampleStamp)
      expect(next.stamps).toHaveLength(1)
      expect(next.stamps[0]).toBe(sampleStamp)
    })

    it('does not mutate the input state', () => {
      const before = emptyState()
      addStamp(before, sampleStamp)
      expect(before.stamps).toHaveLength(0)
    })
  })

  describe('updateStamp', () => {
    it('updates fields on the matching stamp only', () => {
      const state: PlaybookState = {
        v: 2,
        stamps: [sampleStamp, { ...sampleStamp, id: 'stamp-2', itemId: 'macbeth' }],
      }
      const next = updateStamp(state, 'stamp-1', { date: '2025' })
      expect(next.stamps[0].date).toBe('2025')
      expect(next.stamps[1].date).toBe('2024-03-14')
    })

    it('is a no-op when id does not match', () => {
      const state: PlaybookState = { v: 2, stamps: [sampleStamp] }
      const next = updateStamp(state, 'unknown', { date: '2025' })
      expect(next.stamps[0].date).toBe('2024-03-14')
    })
  })

  describe('deleteStamp', () => {
    it('removes a stamp by id', () => {
      const state: PlaybookState = { v: 2, stamps: [sampleStamp] }
      const next = deleteStamp(state, 'stamp-1')
      expect(next.stamps).toHaveLength(0)
    })
  })

  describe('stampsForItem', () => {
    it('filters by itemId and sorts by createdAt asc', () => {
      const state: PlaybookState = {
        v: 2,
        stamps: [
          { ...sampleStamp, id: 'b', createdAt: '2024-04-01T00:00:00.000Z' },
          { ...sampleStamp, id: 'a', createdAt: '2024-03-01T00:00:00.000Z' },
          { ...sampleStamp, id: 'c', itemId: 'macbeth', createdAt: '2024-03-15T00:00:00.000Z' },
        ],
      }
      const out = stampsForItem(state, 'hamlet')
      expect(out.map((s) => s.id)).toEqual(['a', 'b'])
    })
  })

  describe('stampedItemIds', () => {
    it('returns the unique set of items with at least one stamp', () => {
      const state: PlaybookState = {
        v: 2,
        stamps: [
          { ...sampleStamp, id: '1', itemId: 'hamlet' },
          { ...sampleStamp, id: '2', itemId: 'hamlet' },
          { ...sampleStamp, id: '3', itemId: 'macbeth' },
        ],
      }
      expect(stampedItemIds(state)).toEqual(new Set(['hamlet', 'macbeth']))
    })
  })
})
