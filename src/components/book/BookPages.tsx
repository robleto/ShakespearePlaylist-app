'use client'

import { useLayoutEffect, useReducer, useRef } from 'react'
import { FindShowingLink } from '@/components/passport/FindShowingLink'
import type { Item } from '@/engine/types'
import type { Stamp } from '@/types/stamp'
import type { Collection } from '@/engine/types'
import { useCollection } from '@/collections/context'
import { itemsOf } from '@/engine/items'
import { usePlaybook } from '@/hooks/usePlaybook'
import { useAccount } from '@/components/account/AccountProvider'
import { useStampLanding } from '@/hooks/useStampLanding'
import { deriveMode, formatStampDate, statusLine } from '@/lib/stamps'
import { AnnotQuotes } from '@/components/passport/AnnotQuotes'
import { StampAwaiting } from '@/components/passport/Stamp'
import { FitTitle } from '@/components/passport/FitTitle'
import { PageRunner } from '@/components/passport/PageRunner'
import { StampCluster } from './StampCluster'

const pad = (n: number) => String(n).padStart(2, '0')

/* ── Closed-book cover: laid out like a passport ───────────────── */

/*
 * Progress, foil-stamped on the cover: one tick per item in book order,
 * filled once that item has been attested, and the count beneath.
 */
function CoverProgress() {
  const collection = useCollection()
  const { stamps } = usePlaybook()
  const seen = new Set(stamps.map((s) => s.itemId))
  const ordered = itemsOf(collection)
  const count = ordered.filter((p) => seen.has(p.id)).length
  return (
    <div className="cover-progress">
      <div className="cover-ticks" aria-hidden>
        {ordered.map((p) => (
          <span key={p.id} className={seen.has(p.id) ? 'on' : undefined} />
        ))}
      </div>
      <div className="cover-count">
        {pad(count)} of {ordered.length} attested
      </div>
      <CoverHolder />
    </div>
  )
}

/* Whose passport this is, foil-stamped under the count. Display only:
 * a tap anywhere on the cover opens the book; the account lives in the
 * Index sheet and the top nav. */
function CoverHolder() {
  const { status } = useAccount()
  const { account } = usePlaybook()
  if (status === 'off' || status === 'loading') return null
  return (
    <div className={`cover-holder${account ? '' : ' unclaimed'}`}>
      {account ? `Holder · ${account.holderName}` : 'Unclaimed'}
    </div>
  )
}

export function CoverFace({ hint }: { hint?: string }) {
  const { cover, Seal } = useCollection()
  return (
    <div className="book-cover">
      <div className="book-cover-head">
        <div className="book-cover-nation-sub">{cover.nationSub}</div>
        <div className="book-cover-nation">{cover.nation}</div>
      </div>
      <div className="book-cover-mid">
        <div className="book-cover-seal">
          <Seal size={168} />
        </div>
        <CoverProgress />
      </div>
      <div className="book-cover-doc">
        <div className="book-cover-word">{cover.word}</div>
        <div className="book-cover-sub">{cover.sub}</div>
        {hint && <div className="book-cover-hint">{hint}</div>}
      </div>
    </div>
  )
}

/* ── Left leaf: the data page ──────────────────────────────────── */

/** Machine-readable zone, built only from the item's own fields. */
function mrzLines(collection: Collection, item: Item): [string, string] {
  const clean = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/['’]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '<')
      .replace(/^<|<$/g, '')
  const { issuer, codes } = collection.mrz
  const l1 = `PV<${issuer}${clean(item.title)}<<${clean(item.subtitle)}`
    .padEnd(44, '<')
    .slice(0, 44)
  const l2 = [clean(item.serial).replace(/</g, ''), ...codes(item)]
    .join('<')
    .padEnd(44, '<')
    .slice(0, 44)
  return [l1, l2]
}

function Field({ k, v, wide }: { k: string; v: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`dp-field ${wide ? 'wide' : ''}`}>
      <div className="dp-k">{k}</div>
      <div className="dp-v">{v}</div>
    </div>
  )
}

/*
 * The collection's `extra` spec rows are the first to go when room runs
 * short: if the quotes would have to scroll, the data page drops them.
 *
 * The answer depends only on the item and the leaf height, so it is
 * worked out once and shared by every copy of that page (the turning
 * leaf, then the half it settles into). The leaf measures in a layout
 * effect, before paint, so a page never shows fields it then drops.
 * Until the first measurement (the server render) the fields and lines
 * stay invisible rather than flash.
 */
const fitsByPage = new Map<string, boolean>()
let leafHeight = 0
const fitListeners = new Set<() => void>()
function refit() {
  fitsByPage.clear()
  fitListeners.forEach((l) => l())
}
if (typeof document !== 'undefined' && document.fonts) {
  // Web fonts change line wrapping; measure again once they land.
  document.fonts.ready.then(refit)
}

function useRoomForLines(itemId: string) {
  const leafRef = useRef<HTMLDivElement>(null)
  const linesRef = useRef<HTMLDivElement>(null)
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const key = `${itemId}@${leafHeight}`
  const fits = fitsByPage.get(key) // undefined: not measured yet

  useLayoutEffect(() => {
    const leaf = leafRef.current
    const lines = linesRef.current
    if (!leaf || !lines) return
    if (leaf.clientHeight !== leafHeight) {
      leafHeight = leaf.clientHeight
      rerender()
    } else if (fits === undefined) {
      fitsByPage.set(key, lines.scrollHeight <= lines.clientHeight + 1)
      rerender()
    }
  })

  useLayoutEffect(() => {
    const leaf = leafRef.current
    fitListeners.add(rerender)
    if (!leaf || typeof ResizeObserver === 'undefined') {
      return () => void fitListeners.delete(rerender)
    }
    const ro = new ResizeObserver(() => {
      if (leaf.clientHeight !== leafHeight) rerender()
    })
    ro.observe(leaf)
    return () => {
      ro.disconnect()
      fitListeners.delete(rerender)
    }
  }, [])

  return { leafRef, linesRef, fit: fits === undefined ? 'pending' : fits ? 'all' : 'tight' }
}

export function ItemDetailsPage({ item }: { item: Item }) {
  const collection = useCollection()
  const [l1, l2] = mrzLines(collection, item)
  const { leafRef, linesRef, fit } = useRoomForLines(item.id)
  return (
    <div className="page leaf leaf-left" ref={leafRef} data-fit={fit}>
      <PageRunner page={item.pageNumber} />
      <div className="chrome-line thin" style={{ marginTop: 6 }} />

      <FitTitle as="h2" size="56px" style={{ margin: '22px 0 0' }}>
        {item.title}
      </FitTitle>
      <div className="play-sub" style={{ fontSize: 19, marginTop: 6 }}>
        {item.subtitle}
      </div>

      <div className="dp-grid">
        {collection.spec
          .filter((row) => !row.extra || fit !== 'tight')
          .map((row) => (
            <Field
              key={row.label}
              k={row.label}
              v={(row.desktopValue ?? row.value)(item)}
              wide={row.wide}
            />
          ))}
      </div>

      <div className="leaf-scroll" ref={linesRef}>
        <AnnotQuotes
          label={collection.vocab.quotesLabel}
          quotes={item.quotes ?? []}
          refs={item.quoteRefs}
        />
      </div>

      <div className="mrz" aria-hidden>
        <div>{l1}</div>
        <div>{l2}</div>
      </div>
    </div>
  )
}

/* ── Right leaf: the visa page ─────────────────────────────────── */

export function ItemRegisterPage({
  item,
  onRecord,
  onEdit,
}: {
  item: Item
  onRecord: (itemId: string) => void
  onEdit: (stamp: Stamp) => void
}) {
  const collection = useCollection()
  const { stampsForItem } = usePlaybook()
  const stamps = stampsForItem(item.id)
  const mode = deriveMode(stamps)
  const landingId = useStampLanding(stamps)

  return (
    <div className="page leaf leaf-right">
      <div className="runner">
        <span className="spaced">{collection.vocab.registerRunner}</span>
        <span className="spaced register-runner-title">{item.title}</span>
      </div>
      <div className="chrome-line thin" style={{ marginTop: 6 }} />

      <div className="stamp-zone">
        {stamps.length === 0 ? (
          <div
            className="stamp-slot"
            style={{ left: '50%', top: '46%', transform: 'translate(-50%, -50%) rotate(-6deg)' }}
          >
            <StampAwaiting
              onClick={() => onRecord(item.id)}
              label={`Record ${collection.vocab.visit}`}
            />
          </div>
        ) : (
          <StampCluster
            item={item}
            stamps={stamps}
            landingId={landingId}
            onEdit={onEdit}
            scales={[1.25, 1.1, 1, 0.94]}
          />
        )}
      </div>

      <div className="ledger-head">
        <span>Entries</span>
        <span>{stamps.length ? pad(stamps.length) : 'NIL'}</span>
      </div>

      <div className="leaf-scroll">
        {stamps.length === 0 ? (
          <div className="mono-tiny" style={{ padding: '8px 0 12px' }}>
            No {collection.vocab.visits} on record
            {collection.showings && (
              <div style={{ marginTop: 10 }}>
                <FindShowingLink itemId={item.id} />
              </div>
            )}
          </div>
        ) : (
          <ol className="ledger">
            {stamps.map((s, i) => {
              const row = collection.visit.ledger(s.fields, item)
              return (
                <li key={s.id}>
                  <button type="button" className="ledger-row" onClick={() => onEdit(s)}>
                    <span className="ledger-num">{pad(i + 1)}</span>
                    <span className="ledger-date">{formatStampDate(s.date) || 'UNDATED'}</span>
                    <span className="ledger-body">
                      <span className="ledger-co">{row.lead || collection.visit.leadFallback}</span>
                      <span className="ledger-meta">{row.meta || '—'}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        )}
      </div>

      <div className="leaf-foot">
        <div className="dotted" style={{ marginBottom: 8 }} />
        <div className="leaf-foot-row">
          <span className="mono-tiny" style={{ flex: 1, minWidth: 0 }}>
            {statusLine(collection, mode, stamps.length)}
          </span>
          <button
            type="button"
            onClick={() => onRecord(item.id)}
            className={`mono-cap record-btn ${mode === 'unstamped' ? 'is-empty' : ''}`}
          >
            + Record {collection.vocab.visit}
          </button>
        </div>
      </div>
    </div>
  )
}
