import { describe, expect, it } from 'vitest'
import { humanDate } from './VisitDate'

describe('humanDate', () => {
  it('reads partial dates the way people say them', () => {
    expect(humanDate('2024-03-14')).toBe('14 March 2024')
    expect(humanDate('2024-03')).toBe('March 2024')
    expect(humanDate('2024')).toBe('2024')
    expect(humanDate('')).toBe('')
    expect(humanDate('20')).toBe('')
  })
})
