'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCollection } from '@/collections/context'
import { useAccount } from '@/components/account/AccountProvider'

/* Site-level navigation, outside the book: the passport records what
 * you have seen; Showings is where to find what to see next. */
export function TopNav() {
  const collection = useCollection()
  const pathname = usePathname() ?? '/'
  const onShowings = /^(\/[^/]+)?\/showings/.test(pathname)
  const [mark, markEm] = collection.site.mark
  const { status, openAccount } = useAccount()

  return (
    <header className="top-nav">
      <Link href="/" className="top-nav-mark">
        {mark} <em>{markEm}</em>
      </Link>
      <nav aria-label="Site" className="top-nav-links">
        <Link href="/" aria-current={!onShowings ? 'page' : undefined}>
          Passport
        </Link>
        {collection.showings && (
          <Link href="/showings" aria-current={onShowings ? 'page' : undefined}>
            {collection.showings.title}
          </Link>
        )}
        {(status === 'signed-in' || status === 'signed-out') && (
          <button type="button" className="top-nav-account" onClick={openAccount}>
            {status === 'signed-in' ? 'Account' : 'Sign in'}
          </button>
        )}
      </nav>
    </header>
  )
}
