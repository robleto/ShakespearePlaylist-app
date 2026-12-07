import Link from 'next/link'

/* The book's one pointer out to Showings, shown on pages not yet
 * stamped. Lands on that item's listings (or a "none yet" note). */
export function FindShowingLink({ itemId }: { itemId: string }) {
  return (
    <Link href={`/showings?play=${itemId}#play-${itemId}`} className="find-showing mono-cap">
      Find a showing →
    </Link>
  )
}
