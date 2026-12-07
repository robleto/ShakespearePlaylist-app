import { describe, expect, it } from 'vitest'
import { deriveMode, formatStampDate, statusLine } from './stamps'
import { roleLine, shakespeare } from '@/collections/shakespeare/collection'
import type { Stamp } from '@/types/stamp'

const base: Stamp = {
  id: 's-1',
  itemId: 'hamlet',
  date: '2024-03-14',
  fields: { productionCompany: 'Royal Shakespeare Co.', venue: 'Barbican', city: 'London' },
  createdAt: '2024-03-15T10:00:00.000Z',
  source: 'manual',
}

describe('stamps render helpers', () => {
  describe('formatStampDate', () => {
    it('formats YYYY-MM-DD as DD·MMM·YYYY uppercase', () => {
      expect(formatStampDate('2024-03-14')).toBe('14·MAR·2024')
    })

    it('handles two-digit days and months consistently', () => {
      expect(formatStampDate('2025-10-08')).toBe('08·OCT·2025')
    })

    it('returns empty string for empty input', () => {
      expect(formatStampDate('')).toBe('')
    })

    it('falls back to the input when not parseable', () => {
      expect(formatStampDate('not-a-date')).toBe('not-a-date')
    })

    it('tolerates a full ISO timestamp', () => {
      expect(formatStampDate('2024-03-14T22:00:00.000Z')).toBe('14·MAR·2024')
    })

    it('formats year + month as MMM·YYYY', () => {
      expect(formatStampDate('2024-03')).toBe('MAR·2024')
      expect(formatStampDate('2025-10')).toBe('OCT·2025')
    })

    it('passes year-only through unchanged', () => {
      expect(formatStampDate('2024')).toBe('2024')
    })
  })

  describe('shakespeare visit text', () => {
    const { face, ledger } = shakespeare.visit

    it('stamp face prefers venue, falls back to company', () => {
      expect(face(base.fields)).toEqual({ place: 'Barbican', locale: 'London' })
      expect(face({ productionCompany: 'RSC' })).toEqual({ place: 'RSC', locale: '' })
    })

    it('ledger leads with company and joins venue, city, role', () => {
      expect(ledger({ ...base.fields, director: 'Robert Icke' })).toEqual({
        lead: 'Royal Shakespeare Co.',
        meta: 'Barbican · London · Dir. Robert Icke',
      })
      expect(ledger({ venue: 'Barbican' })).toEqual({ lead: '', meta: 'Barbican' })
    })

    it('role prefers director, then lead actor, else empty', () => {
      expect(roleLine({ director: 'Robert Icke', leadActor: 'X' })).toBe('Dir. Robert Icke')
      expect(roleLine({ leadActor: 'Adjoa Andoh' })).toBe('Lead — Adjoa Andoh')
      expect(roleLine({})).toBe('')
    })
  })

  describe('deriveMode', () => {
    it('unstamped on empty array', () => {
      expect(deriveMode([])).toBe('unstamped')
    })

    it('stamped on a single stamp with a date', () => {
      expect(deriveMode([base])).toBe('stamped')
    })

    it('multi when more than one stamp', () => {
      expect(deriveMode([base, { ...base, id: 's-2' }])).toBe('multi')
    })

    it('nodata when every stamp is empty across all fields', () => {
      const empty: Stamp = {
        id: 's-empty',
        itemId: 'hamlet',
        date: '',
        fields: {},
        createdAt: '2024-03-15T10:00:00.000Z',
        source: 'manual',
      }
      expect(deriveMode([empty])).toBe('nodata')
    })

    it('stamped when only the date is empty but other fields are filled', () => {
      expect(deriveMode([{ ...base, date: '' }])).toBe('stamped')
    })

    it('stamped when only the date is filled (year-only counts)', () => {
      const yearOnly: Stamp = {
        id: 's-year',
        itemId: 'hamlet',
        date: '2023',
        fields: {},
        createdAt: '2024-03-15T10:00:00.000Z',
        source: 'manual',
      }
      expect(deriveMode([yearOnly])).toBe('stamped')
    })
  })

  describe('statusLine', () => {
    it('uses the collection visit nouns', () => {
      expect(statusLine('unstamped', 0)).toBe('STATUS · AWAITING INSPECTION')
      expect(statusLine('stamped', 1)).toBe('STATUS · ATTESTED · 01 VIEWING')
      expect(statusLine('multi', 3)).toBe('STATUS · ATTESTED · 03 VIEWINGS')
    })
  })
})
