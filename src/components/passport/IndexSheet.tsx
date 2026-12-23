'use client'

import { useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useCollection } from '@/collections/context'
import { itemsOf } from '@/engine/items'
import { itemHref } from '@/lib/navigation'
import { usePlaybook } from '@/hooks/usePlaybook'
import { useBookGo } from '@/hooks/useBookNav'
import { useAccount } from '@/components/account/AccountProvider'
import { downloadStamps } from '@/lib/export-stamps'

export function IndexSheet({
  open,
  onClose,
  currentItemId,
}: {
  open: boolean
  onClose: () => void
  currentItemId?: string
}) {
  const collection = useCollection()
  const ITEMS = itemsOf(collection)
  const { stamps } = usePlaybook()
  const go = useBookGo()

  // Lock body scroll while open + close on Escape
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const stampCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const s of stamps) counts[s.itemId] = (counts[s.itemId] ?? 0) + 1
    return counts
  }, [stamps])
  const attestedTotal = Object.keys(stampCounts).length

  if (!open) return null

  const { vocab } = collection
  const groups = collection.categories
    .map(({ key, heading }) => ({
      label: heading,
      items: ITEMS.filter((i) => i.category === key),
    }))
    .filter((g) => g.items.length > 0)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Index"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
    >
      <button
        type="button"
        aria-label="Close index"
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.35)',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      />
      <div
        className="page"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 480,
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: '20px 20px 24px',
          borderTop: '2px solid var(--ink)',
          animation: 'sheet-in 220ms ease-out',
        }}
      >
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            paddingBottom: 10,
            borderBottom: '1px solid var(--ink)',
            marginBottom: 14,
          }}
        >
          <div>
            <div className="mono-tiny" style={{ fontSize: 8 }}>
              {vocab.indexKicker} · {String(attestedTotal).padStart(2, '0')}/{ITEMS.length} ATTESTED
            </div>
            <div className="play-title" style={{ fontSize: 22, marginTop: 2, lineHeight: 1 }}>
              The Index
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mono-cap"
            aria-label="Close"
            style={{
              background: 'transparent',
              border: '1px solid var(--ink-faint)',
              padding: '4px 10px',
              color: 'var(--ink)',
              cursor: 'pointer',
              fontSize: 9,
            }}
          >
            CLOSE
          </button>
        </header>

        {groups.map((group) => (
          <section key={group.label} style={{ marginBottom: 18 }}>
            <h3
              className="mono-cap"
              style={{
                fontSize: 9,
                color: 'var(--vermilion)',
                margin: '0 0 6px',
                paddingBottom: 4,
                borderBottom: '1px dotted var(--ink-faint)',
              }}
            >
              {group.label} · {String(group.items.length).padStart(2, '0')}
            </h3>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {group.items.map((item) => {
                const active = item.id === currentItemId
                const count = stampCounts[item.id] ?? 0
                const attested = count > 0
                return (
                  <li key={item.id}>
                    <Link
                      href={itemHref(collection, item.id)}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                        e.preventDefault()
                        onClose()
                        go(itemHref(collection, item.id))
                      }}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'auto 1fr auto',
                        alignItems: 'baseline',
                        gap: 10,
                        padding: '7px 0',
                        borderBottom: '1px dotted var(--ink-hair)',
                        textDecoration: 'none',
                        color: 'var(--ink)',
                        opacity: active ? 1 : 0.92,
                      }}
                    >
                      <span
                        aria-hidden
                        style={{
                          width: 12,
                          textAlign: 'center',
                          fontFamily: 'var(--font-mono), monospace',
                          fontSize: 11,
                          color: attested ? 'var(--vermilion)' : 'var(--ink-faint)',
                          lineHeight: 1,
                        }}
                      >
                        {attested ? '◉' : '○'}
                      </span>
                      <span
                        className="play-title"
                        style={{
                          fontSize: 18,
                          lineHeight: 1.05,
                          fontWeight: active ? 600 : 500,
                        }}
                      >
                        {item.title}
                        {active && (
                          <span
                            className="mono-tiny"
                            style={{
                              marginLeft: 8,
                              color: 'var(--vermilion)',
                              fontSize: 7,
                            }}
                          >
                            ← HERE
                          </span>
                        )}
                      </span>
                      <span
                        className="f-mono"
                        style={{
                          fontSize: 9,
                          letterSpacing: '0.18em',
                          color: 'var(--ink-soft)',
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.serial}
                        <br />
                        {attested
                          ? `${String(count).padStart(2, '0')} ${(count > 1 ? vocab.visits : vocab.visit).toUpperCase()}`
                          : `PAGE ${String(item.pageNumber).padStart(2, '0')} / ${ITEMS.length}`}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}

        <footer
          className="mono-tiny"
          style={{
            borderTop: '1px solid var(--ink-faint)',
            paddingTop: 10,
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 7.5,
          }}
        >
          <span>{vocab.indexFooter}</span>
          <span style={{ display: 'flex', gap: 12 }}>
            <ExportLink />
            <HolderLink />
          </span>
        </footer>
      </div>

      <style jsx>{`
        @keyframes sheet-in {
          from {
            transform: translateY(24px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}

/* Save every stamp to a spreadsheet file, signed in or not. */
function ExportLink() {
  const collection = useCollection()
  const { stamps } = usePlaybook()
  if (stamps.length === 0) return null
  return (
    <button
      type="button"
      onClick={() => downloadStamps(collection, stamps)}
      className="mono-tiny"
      style={{
        background: 'none',
        border: 'none',
        padding: 0,
        fontSize: 'inherit',
        color: 'var(--ink)',
        cursor: 'pointer',
        textDecoration: 'underline',
        textUnderlineOffset: 2,
      }}
    >
      EXPORT CSV
    </button>
  )
}

/* The account entry on phones, where the top nav has no room for it. */
function HolderLink() {
  const { status, user, openAccount } = useAccount()
  const label = '★ HOLDER PROPERTY ★'
  if (status !== 'signed-in' && status !== 'signed-out') {
    return <span style={{ color: 'var(--vermilion)' }}>{label}</span>
  }
  return (
    <button
      type="button"
      onClick={openAccount}
      className="mono-tiny"
      style={{
        background: 'none',
        border: 'none',
        padding: 0,
        fontSize: 'inherit',
        color: 'var(--vermilion)',
        cursor: 'pointer',
        textDecoration: 'underline',
        textUnderlineOffset: 2,
      }}
    >
      {status === 'signed-in' ? `★ ${user?.name || 'HOLDER'} · ACCOUNT ★` : '★ SIGN IN TO KEEP ★'}
    </button>
  )
}
