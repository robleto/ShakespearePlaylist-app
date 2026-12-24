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
  const { status, user, openAccount } = useAccount()
  const ready = status === 'signed-in' || status === 'signed-out'
  const signedIn = status === 'signed-in'
  const initial = (user?.name || user?.email || '').trim().charAt(0).toUpperCase()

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
        {ready && (
          <button type="button" className="top-nav-account" onClick={openAccount}>
            {signedIn ? 'Account' : 'Sign in'}
          </button>
        )}
      </nav>
      {/* Phones: the account as a round badge, since there is no room for the word. */}
      <button
        type="button"
        className={`top-nav-badge${signedIn ? ' is-signed-in' : ''}`}
        onClick={openAccount}
        disabled={!ready}
        aria-label={signedIn ? 'Account and settings' : 'Sign in'}
      >
        {signedIn && initial ? (
          initial
        ) : (
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <circle cx="12" cy="8.5" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M4.8 19.5c1.3-3.4 4-5 7.2-5s5.9 1.6 7.2 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>
    </header>
  )
}
