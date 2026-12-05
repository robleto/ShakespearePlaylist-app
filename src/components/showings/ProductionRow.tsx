import type { Production } from '@/types/production'
import { formatRun } from '@/lib/format'

/** One listing. `lead` is the headline (play title or company). */
export function ProductionRow({
  production: p,
  lead,
  sub,
}: {
  production: Production
  lead: string
  sub: string
}) {
  return (
    <li className="sh-row">
      <div className="sh-row-body">
        <div className="sh-row-lead">{lead}</div>
        <div className="sh-row-sub">{sub}</div>
        {p.note ? <div className="sh-row-note">{p.note}</div> : null}
      </div>
      <div className="sh-row-side">
        <span className="sh-row-run">{formatRun(p.startDate, p.endDate)}</span>
        <a href={p.url} target="_blank" rel="noopener noreferrer" className="sh-row-link">
          Listing →
        </a>
      </div>
    </li>
  )
}
