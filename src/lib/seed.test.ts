import { describe, expect, it } from 'vitest'
import { applySeed, deleteStamp, emptyState, type SeedFile } from './playbook-storage'
import seedJson from '@/collections/shakespeare/seed.json'
import { getItem } from '@/engine/items'
import { shakespeare } from '@/collections/shakespeare/collection'

const seed: SeedFile = {
  version: 'v1',
  viewings: [
    {
      id: 'seed-a',
      itemId: 'hamlet',
      date: '2019-08',
      fields: { productionCompany: 'A', venue: 'V', city: 'C' },
    },
    {
      id: 'seed-b',
      itemId: 'macbeth',
      date: '2015',
      fields: { productionCompany: 'B', venue: 'V', city: 'C' },
    },
  ],
}

describe('applySeed', () => {
  it('merges seed viewings into an empty playbook with date-derived createdAt', () => {
    const s = applySeed(emptyState(), seed)
    expect(s.seed).toBe('v1')
    expect(s.stamps.map((x) => x.id)).toEqual(['seed-a', 'seed-b'])
    expect(s.stamps[0].createdAt).toBe('2019-08-01T00:00:00.000Z')
    expect(s.stamps[1].createdAt).toBe('2015-01-01T00:00:00.000Z')
  })

  it('is a no-op once that version is applied, so deletions stick', () => {
    const once = deleteStamp(applySeed(emptyState(), seed), 'seed-a')
    expect(applySeed(once, seed)).toBe(once)
  })

  it('on a new version adds only ids not already present', () => {
    const once = applySeed(emptyState(), seed)
    const next = applySeed(once, {
      version: 'v2',
      viewings: [...seed.viewings, { ...seed.viewings[0], id: 'seed-c' }],
    })
    expect(next.stamps.map((x) => x.id)).toEqual(['seed-a', 'seed-b', 'seed-c'])
  })

  it('the shakespeare seed.json is well formed', () => {
    const ids = new Set<string>()
    for (const v of seedJson.viewings) {
      expect(getItem(shakespeare, v.itemId), v.itemId).toBeDefined()
      expect(v.date).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/)
      expect(ids.has(v.id), v.id).toBe(false)
      ids.add(v.id)
    }
  })
})
