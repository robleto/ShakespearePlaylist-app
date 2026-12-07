import type { Stamp } from '@/types/stamp'
import type { Collection } from '@/engine/types'

export type StampMode = 'unstamped' | 'stamped' | 'multi' | 'nodata'

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

/** Format a partial-or-full ISO date as the design's "14·MAR·2024".
 * Accepts:
 *   "2024-03-14" → "14·MAR·2024"
 *   "2024-03"    → "MAR·2024"
 *   "2024"       → "2024"
 *   ""           → ""
 */
export function formatStampDate(iso: string): string {
  if (!iso) return ''
  const full = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (full) {
    const [, year, month, day] = full
    const idx = parseInt(month, 10) - 1
    return `${day}·${MONTHS[idx] ?? month}·${year}`
  }
  const yearMonth = iso.match(/^(\d{4})-(\d{2})$/)
  if (yearMonth) {
    const [, year, month] = yearMonth
    const idx = parseInt(month, 10) - 1
    return `${MONTHS[idx] ?? month}·${year}`
  }
  const yearOnly = iso.match(/^\d{4}$/)
  if (yearOnly) return iso
  return iso
}

/** A stamp is "documented" if it carries any substantive detail. An empty
 * attestation — the user said "I saw it" without filling anything in —
 * renders as the seen-nodata mark.
 */
function isDocumented(s: Stamp): boolean {
  return !!(s.date || s.notes || Object.values(s.fields).some(Boolean))
}

export function deriveMode(stamps: Stamp[]): StampMode {
  if (stamps.length === 0) return 'unstamped'
  if (stamps.every((s) => !isDocumented(s))) return 'nodata'
  if (stamps.length === 1) return 'stamped'
  return 'multi'
}

/** Registry status line shown at the foot of an item page. */
export function statusLine(c: Collection, mode: StampMode, count: number): string {
  const { visit, visits } = c.vocab
  if (mode === 'unstamped') return 'STATUS · AWAITING INSPECTION'
  if (mode === 'nodata') return 'STATUS · ATTESTED · UNDOCUMENTED'
  if (mode === 'multi') {
    return `STATUS · ATTESTED · ${String(count).padStart(2, '0')} ${visits.toUpperCase()}`
  }
  return `STATUS · ATTESTED · 01 ${visit.toUpperCase()}`
}
