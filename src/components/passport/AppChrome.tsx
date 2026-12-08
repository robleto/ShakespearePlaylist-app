'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IndexSheet } from './IndexSheet'
import { StampSheet } from './StampSheet'
import { isCoverPath, itemIdFromPath } from '@/lib/navigation'
import { useCollection } from '@/collections/context'

/** Recording from the bar: no item chosen, the words name it. */
const INTAKE = { kind: 'new' } as const

export function AppChrome() {
  const [indexOpen, setIndexOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const closeChat = useCallback(() => setChatOpen(false), [])
  const collection = useCollection()
  const pathname = usePathname()
  const onCover = isCoverPath(collection, pathname)
  const currentItemId = itemIdFromPath(collection, pathname)

  return (
    <>
      <nav
        aria-label="Passport"
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          padding: '10px 16px calc(10px + env(safe-area-inset-bottom, 0px))',
          background: 'var(--paper)',
          borderTop: '1px solid var(--ink)',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 8,
          zIndex: 40,
        }}
      >
        <Link
          href="/"
          aria-current={onCover ? 'page' : undefined}
          className="mono-cap"
          style={{
            textAlign: 'center',
            padding: '9px 6px',
            border: `1px solid ${onCover ? 'var(--ink)' : 'var(--ink-faint)'}`,
            color: 'var(--ink)',
            textDecoration: 'none',
            background: onCover ? 'var(--paper-deep)' : 'transparent',
            fontSize: 10,
          }}
        >
          HOME
        </Link>
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="mono-cap"
          style={{
            textAlign: 'center',
            padding: '9px 6px',
            border: '1px solid var(--ink)',
            color: 'var(--paper)',
            background: 'var(--ink)',
            cursor: 'pointer',
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          INTAKE
        </button>
        <button
          type="button"
          onClick={() => setIndexOpen(true)}
          className="mono-cap"
          style={{
            textAlign: 'center',
            padding: '9px 6px',
            border: '1px solid var(--ink-faint)',
            color: 'var(--ink)',
            background: 'transparent',
            cursor: 'pointer',
            fontSize: 10,
          }}
        >
          INDEX
        </button>
      </nav>
      <IndexSheet
        open={indexOpen}
        onClose={() => setIndexOpen(false)}
        currentItemId={currentItemId}
      />
      <StampSheet mode={chatOpen ? INTAKE : null} onClose={closeChat} />
    </>
  )
}
