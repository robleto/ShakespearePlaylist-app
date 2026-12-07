import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { shakespeare } from './shakespeare/collection'

// Every collection pack must pass these. Add new packs to the list.
const COLLECTIONS = [shakespeare]

describe.each(COLLECTIONS)('collection $id', (c) => {
  it('has unique item ids and serials', () => {
    expect(new Set(c.items.map((i) => i.id)).size).toBe(c.items.length)
    expect(new Set(c.items.map((i) => i.serial)).size).toBe(c.items.length)
  })

  it('numbers its pages 1..n with no gaps', () => {
    const pages = c.items.map((i) => i.pageNumber).sort((a, b) => a - b)
    expect(pages).toEqual(c.items.map((_, i) => i + 1))
  })

  it('puts every item in a declared category', () => {
    const keys = new Set(c.categories.map((k) => k.key))
    for (const item of c.items) expect(keys.has(item.category), item.id).toBe(true)
  })

  it('points plates at files that exist', () => {
    for (const item of c.items) {
      if (!item.plate) continue
      expect(fs.existsSync(path.join(process.cwd(), 'public', item.plate)), item.plate).toBe(true)
    }
  })

  it('renders every spec row and MRZ code for every item', () => {
    for (const item of c.items) {
      for (const row of c.spec) {
        expect(row.value(item), `${item.id} · ${row.label}`).not.toBeUndefined()
      }
      for (const code of c.mrz.codes(item)) expect(code, item.id).not.toMatch(/undefined|NaN/)
    }
  })
})
