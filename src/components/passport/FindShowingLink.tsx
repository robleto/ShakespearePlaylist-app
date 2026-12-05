import Link from 'next/link'

/* The book's one pointer out to Showings, shown on pages not yet
 * stamped. Lands on that play's listings (or a "none yet" note). */
export function FindShowingLink({ playId }: { playId: string }) {
  return (
    <Link href={`/showings?play=${playId}#play-${playId}`} className="find-showing mono-cap">
      Find a showing →
    </Link>
  )
}
