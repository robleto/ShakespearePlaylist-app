import type { Collection } from '@/engine/types'
import type { Stamp } from '@/types/stamp'
import { getItem } from '@/engine/items'

/*
 * A passport's stamps as a spreadsheet: one row per stamp, oldest first,
 * with the item's title beside its id so the file reads on its own. The
 * id and timestamps ride along so the file can be read back in later.
 */
export function stampsToCsv(collection: Collection, stamps: Stamp[]): string {
  const fields = collection.visit.fields
  const header = [
    'Title',
    'Date',
    ...fields.map((f) => f.label),
    'Notes',
    'Item id',
    'Stamp id',
    'Created',
    'Updated',
    'Source',
  ]
  const rows = [...stamps]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map((s) => [
      getItem(collection, s.itemId)?.title ?? s.itemId,
      s.date,
      ...fields.map((f) => s.fields[f.key] ?? ''),
      s.notes ?? '',
      s.itemId,
      s.id,
      s.createdAt,
      s.updatedAt,
      s.source,
    ])
  // CRLF and a BOM so Excel opens it as UTF-8.
  return '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

function csvCell(value: string): string {
  // A leading = + - @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** "shakespeare-stamps-2026-12-23.csv" */
export function exportFilename(collection: Collection, now = new Date()): string {
  return `${collection.id}-stamps-${now.toISOString().slice(0, 10)}.csv`
}

/** Save the stamps to the user's device as a CSV file. */
export function downloadStamps(collection: Collection, stamps: Stamp[]): void {
  const blob = new Blob([stampsToCsv(collection, stamps)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = exportFilename(collection)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
