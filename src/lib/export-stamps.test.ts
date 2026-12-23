import { describe, expect, it } from 'vitest'
import { exportFilename, stampsToCsv } from './export-stamps'
import { shakespeare } from '@/collections/shakespeare/collection'
import type { Stamp } from '@/types/stamp'

const stamp = (over: Partial<Stamp>): Stamp => ({
  id: 's-1',
  itemId: 'hamlet',
  date: '2024-03-14',
  fields: {},
  createdAt: '2024-03-15T10:00:00.000Z',
  updatedAt: '2024-03-15T10:00:00.000Z',
  source: 'manual',
  ...over,
})

const lines = (csv: string) =>
  csv
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split('\r\n')

describe('stampsToCsv', () => {
  it('writes a header from the collection fields and one row per stamp', () => {
    const csv = stampsToCsv(shakespeare, [stamp({})])
    const [header, row] = lines(csv)
    expect(header.startsWith('Title,Date,')).toBe(true)
    expect(header).toContain('Notes')
    expect(row.startsWith('Hamlet,2024-03-14,')).toBe(true)
    expect(csv.startsWith('\uFEFF')).toBe(true)
  })

  it('sorts oldest first', () => {
    const csv = stampsToCsv(shakespeare, [
      stamp({ id: 'b', itemId: 'macbeth', date: '2005-10' }),
      stamp({ id: 'a', date: '2003' }),
    ])
    expect(
      lines(csv)
        .slice(1)
        .map((r) => r.split(',')[0])
    ).toEqual(['Hamlet', 'Macbeth'])
  })

  it('quotes commas, quotes and newlines', () => {
    const [, row] = lines(stampsToCsv(shakespeare, [stamp({ notes: 'Loud, "great"\nshow' })]))
    expect(row).toContain('"Loud, ""great""\nshow"')
  })

  it('defuses spreadsheet formulas', () => {
    const [, row] = lines(stampsToCsv(shakespeare, [stamp({ notes: '=HYPERLINK("x")' })]))
    expect(row).toContain(`"'=HYPERLINK(""x"")"`)
  })

  it('falls back to the id for an unknown item', () => {
    const [, row] = lines(stampsToCsv(shakespeare, [stamp({ itemId: 'cardenio' })]))
    expect(row.startsWith('cardenio,')).toBe(true)
  })
})

describe('exportFilename', () => {
  it('names the file by collection and day', () => {
    expect(exportFilename(shakespeare, new Date('2026-12-23T12:00:00Z'))).toBe(
      'shakespeare-stamps-2026-12-23.csv'
    )
  })
})
