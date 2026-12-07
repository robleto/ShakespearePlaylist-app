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

  it('declares unique visit field keys, and seeds use only those', () => {
    const keys = c.visit.fields.map((f) => f.key)
    expect(new Set(keys).size).toBe(keys.length)
    const seed = c.seed as { viewings?: { itemId: string; fields: object }[] } | undefined
    const ids = new Set(c.items.map((i) => i.id))
    for (const v of seed?.viewings ?? []) {
      expect(ids.has(v.itemId), v.itemId).toBe(true)
      for (const k of Object.keys(v.fields)) expect(keys, `${v.itemId} · ${k}`).toContain(k)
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
