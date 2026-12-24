import Link from 'next/link'
import type { Production } from '@/types/production'
import { isRunning } from '@/hooks/useShowings'

const short = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/*
 * On a page not yet stamped: a production you could see. Running now
 * reads "On stage now … until 23 Jan"; one still to come reads "Opens".
 * Links to this play's listings in Showings.
 */
export function ShowingAlert({ itemId, showings }: { itemId: string; showings: Production[] }) {
  const next = showings[0]
  if (!next) return null
  const running = isRunning(next)
  const more = showings.length - 1
  return (
    <Link href={`/showings?item=${itemId}#item-${itemId}`} className="showing-alert">
      <span className="showing-alert-dot" aria-hidden="true" />
      <span className="showing-alert-text">
        <span className="mono-cap showing-alert-kicker">
          {running
            ? `On stage now · until ${short(next.endDate)}`
            : `Opens ${short(next.startDate)}`}
          {more > 0 ? ` · +${more} more` : ''}
        </span>
        <span className="showing-alert-where">
          {next.productionCompany || next.venue}, {next.city}
        </span>
      </span>
      <span className="mono-cap showing-alert-go" aria-hidden="true">
        →
      </span>
    </Link>
  )
}
