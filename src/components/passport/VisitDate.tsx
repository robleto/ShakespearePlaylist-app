'use client'

/*
 * A visit date as people remember it: a year, maybe a month, maybe a
 * day. Stored as a partial ISO string ("2024", "2024-03", "2024-03-14")
 * so the stamp and its sort order stay as they were.
 */

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

type Parts = { year: string; month: string; day: string }

function split(iso: string): Parts {
  const [year = '', month = '', day = ''] = iso.split('-')
  return { year, month, day }
}

function join({ year, month, day }: Parts): string {
  if (!/^\d{4}$/.test(year)) return year
  if (!month) return year
  if (!day) return `${year}-${month}`
  return `${year}-${month}-${day}`
}

const CARET = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5'%3E%3Cpath d='M0 0h8L4 5z' fill='%23596273'/%3E%3C/svg%3E")`

function daysIn(year: string, month: string): number {
  const y = /^\d{4}$/.test(year) ? Number(year) : 2000 // a leap year allows 29 Feb
  return new Date(y, Number(month), 0).getDate()
}

/** "14 March 2024", "March 2024", "2024", or "" */
export function humanDate(iso: string): string {
  const { year, month, day } = split(iso)
  if (!/^\d{4}$/.test(year)) return ''
  const m = month ? MONTHS[Number(month) - 1] : ''
  return [day ? String(Number(day)) : '', m, year].filter(Boolean).join(' ')
}

export function VisitDate({
  value,
  onChange,
  inputStyle,
}: {
  value: string
  onChange: (iso: string) => void
  inputStyle: React.CSSProperties
}) {
  const parts = split(value)
  const set = (patch: Partial<Parts>) => {
    const next = { ...parts, ...patch }
    if (!next.month) next.day = ''
    if (next.day && Number(next.day) > daysIn(next.year, next.month)) next.day = ''
    onChange(join(next))
  }
  const selectStyle: React.CSSProperties = {
    ...inputStyle,
    appearance: 'none',
    cursor: 'pointer',
    paddingRight: 24,
    backgroundImage: CARET,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 9px center',
  }

  return (
    <fieldset style={{ border: 'none', margin: '0 0 12px', padding: 0, minWidth: 0 }}>
      <legend
        className="mono-cap"
        style={{
          fontSize: 8,
          letterSpacing: '0.18em',
          color: 'var(--ink-soft)',
          marginBottom: 4,
          padding: 0,
        }}
      >
        When
      </legend>
      <div style={{ display: 'grid', gridTemplateColumns: '5.5em 1fr 5em', gap: 6 }}>
        <input
          type="text"
          inputMode="numeric"
          maxLength={4}
          aria-label="Year"
          placeholder="Year"
          value={parts.year}
          onChange={(e) => set({ year: e.target.value.replace(/\D/g, '') })}
          autoComplete="off"
          style={{ ...inputStyle, fontVariantNumeric: 'tabular-nums' }}
        />
        <select
          aria-label="Month (optional)"
          value={parts.month}
          disabled={!/^\d{4}$/.test(parts.year)}
          onChange={(e) => set({ month: e.target.value })}
          style={{ ...selectStyle, color: parts.month ? 'var(--ink)' : 'var(--ink-faint)' }}
        >
          <option value="">Month</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={String(i + 1).padStart(2, '0')}>
              {m}
            </option>
          ))}
        </select>
        <select
          aria-label="Day (optional)"
          value={parts.day}
          disabled={!parts.month}
          onChange={(e) => set({ day: e.target.value })}
          style={{ ...selectStyle, color: parts.day ? 'var(--ink)' : 'var(--ink-faint)' }}
        >
          <option value="">Day</option>
          {Array.from({ length: daysIn(parts.year, parts.month || '01') }, (_, i) => {
            const d = String(i + 1).padStart(2, '0')
            return (
              <option key={d} value={d}>
                {i + 1}
              </option>
            )
          })}
        </select>
      </div>
      <div className="play-sub" style={{ fontSize: 12, marginTop: 5, color: 'var(--ink-soft)' }}>
        The year is enough. Add the month and day if you know them.
      </div>
    </fieldset>
  )
}
