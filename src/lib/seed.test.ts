import { describe, expect, it } from 'vitest'
import seedJson from '@/collections/shakespeare/seed.json'
import { getItem } from '@/engine/items'
import { shakespeare } from '@/collections/shakespeare/collection'
import { isSeedStamp } from './playbook-storage'

/* seed.json holds the site owner's viewings, loaded into their account by
 * scripts/import-seed.ts. Browsers drop any "seed-…" stamps they still hold. */
describe('shakespeare seed.json', () => {
  it('is well formed', () => {
    const ids = new Set<string>()
    // The seed predates the single "where" field; stamps still read these.
    const legacy = ['productionCompany', 'venue', 'city', 'director', 'leadActor']
    const keys = [...shakespeare.visit.fields.map((f) => f.key), ...legacy]
    for (const v of seedJson.viewings) {
      expect(getItem(shakespeare, v.itemId), v.itemId).toBeDefined()
      expect(v.date).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/)
      expect(ids.has(v.id), v.id).toBe(false)
      ids.add(v.id)
      for (const k of Object.keys(v.fields)) expect(keys, `${v.itemId} · ${k}`).toContain(k)
    }
  })

  it('uses ids the browser recognises as seeded', () => {
    for (const v of seedJson.viewings) expect(isSeedStamp(v), v.id).toBe(true)
  })
})
