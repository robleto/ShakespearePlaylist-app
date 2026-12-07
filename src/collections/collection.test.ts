import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { COLLECTIONS } from '.'
import { COLLECTION_IDS, collectionIdForHost } from './hosts'

// Every registered collection pack must pass these.
describe.each(Object.values(COLLECTIONS))('collection $id', (c) => {
  it('is registered under its own id', () => {
    expect(COLLECTIONS[c.id as keyof typeof COLLECTIONS]).toBe(c)
  })

  it('has a url-safe item segment that no app route already uses', () => {
    expect(c.itemSegment).toMatch(/^[a-z]+$/)
    expect(['showings', 'api', '_next']).not.toContain(c.itemSegment)
  })

  it('points its icons at files that exist', () => {
    for (const icon of [c.icons.svg, c.icons.apple].filter(Boolean) as string[]) {
      expect(fs.existsSync(path.join(process.cwd(), 'public', icon)), icon).toBe(true)
    }
  })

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

describe('collections registry', () => {
  it('has a pack for every id the host map knows', () => {
    expect(Object.keys(COLLECTIONS).sort()).toEqual([...COLLECTION_IDS].sort())
  })

  it('gives every collection its own storage key and item segment', () => {
    const all = Object.values(COLLECTIONS)
    expect(new Set(all.map((c) => c.storageKey)).size).toBe(all.length)
    expect(new Set(all.map((c) => c.itemSegment)).size).toBe(all.length)
  })
})

describe('collectionIdForHost', () => {
  it('picks a collection by leading label, with or without a port', () => {
    expect(collectionIdForHost('ballparks.localhost:3001')).toBe('ballparks')
    expect(collectionIdForHost('BALLPARKS.example.com')).toBe('ballparks')
    expect(collectionIdForHost('shakespeare.localhost')).toBe('shakespeare')
  })

  it('falls back to the default for anything else', () => {
    expect(collectionIdForHost('localhost:3001')).toBe('shakespeare')
    expect(collectionIdForHost('deploy-preview-3--site.netlify.app')).toBe('shakespeare')
    expect(collectionIdForHost(null)).toBe('shakespeare')
  })
})
