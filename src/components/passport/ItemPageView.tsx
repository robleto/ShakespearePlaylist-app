'use client'

import { useState } from 'react'
import type { Stamp } from '@/types/stamp'
import type { Item } from '@/engine/types'
import { useCollection } from '@/collections/context'
import { usePlaybook } from '@/hooks/usePlaybook'
import { deriveMode, statusLine } from '@/lib/stamps'
import { useStampLanding } from '@/hooks/useStampLanding'
import { PageRunner } from './PageRunner'
import { ItemPlate } from './ItemPlate'
import { SpecBlock } from './SpecBlock'
import { AnnotQuotes } from './AnnotQuotes'
import { FitTitle } from './FitTitle'
import { FindShowingLink } from './FindShowingLink'
import { StampOverlay } from './StampOverlay'
import { StampSheet } from './StampSheet'
import { StampCluster } from '@/components/book/StampCluster'

type SheetMode = { kind: 'new'; itemId: string } | { kind: 'edit'; stamp: Stamp } | null

export function ItemPageView({ item }: { item: Item }) {
  const collection = useCollection()
  const { stampsForItem } = usePlaybook()
  const stamps = stampsForItem(item.id)
  const mode = deriveMode(stamps)
  const [sheetMode, setSheetMode] = useState<SheetMode>(null)

  const landingId = useStampLanding(stamps)

  function openEdit(stampId: string) {
    const target = stamps.find((s) => s.id === stampId)
    if (target) setSheetMode({ kind: 'edit', stamp: target })
  }

  const statusText = statusLine(collection, mode, stamps.length)

  return (
    <>
      <div
        className="page"
        style={{
          padding: '18px 20px 14px',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <PageRunner page={item.pageNumber} />
        <div className="chrome-line thin" style={{ marginTop: 6 }} />

        <FitTitle size="46px * var(--pp-title-k, 1)" style={{ margin: '14px 0 0' }}>
          {item.title}
        </FitTitle>
        <div className="play-sub" style={{ fontSize: 16, marginTop: 2 }}>
          {item.subtitle}
        </div>

        {/* The stamp area is the one block that yields on a short
            screen (see .pp-stamp-area), so the notable lines below
            always keep a readable share of the leaf. */}
        <div
          className="pp-stamp-area"
          style={{
            position: 'relative',
            margin: '4px -8px 6px',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'visible',
          }}
        >
          {/* The plate lives inside the stamps once the item is attested,
              so it shows exactly once: on the bare page while awaiting,
              in ink on every stamp after. */}
          {mode === 'unstamped' ? (
            <>
              <ItemPlate item={item} />
              <StampOverlay
                onRecord={() => setSheetMode({ kind: 'new', itemId: item.id })}
                label={`Record ${collection.vocab.visit}`}
              />
            </>
          ) : (
            <StampCluster
              item={item}
              stamps={stamps}
              landingId={landingId}
              onEdit={(s) => openEdit(s.id)}
              scales={[1.05, 0.92, 0.82, 0.74]}
            />
          )}
        </div>

        <div className="dotted" style={{ margin: '2px 0 10px' }} />

        <SpecBlock item={item} />

        <div className="dotted" style={{ margin: '10px 0' }} />

        {/* Whichever block lands here takes whatever vertical space
            remains and scrolls internally if it overflows. Keeps the
            page-as-leaf bounded; user scrolls the section, not the leaf. */}
        <div className="pp-lines">
          {mode === 'unstamped' && collection.showings && (
            <div style={{ marginBottom: 10 }}>
              <FindShowingLink itemId={item.id} />
            </div>
          )}
          <AnnotQuotes
            label={collection.vocab.quotesLabel}
            quotes={item.quotes ?? []}
            refs={item.quoteRefs}
          />
        </div>

        {/* footer status + record affordance — fixed at the bottom of
            the page card via flex flow, not absolute positioning, so
            the scrollable section above never collides with it. */}
        <div style={{ flexShrink: 0, marginTop: 6 }}>
          <div className="dotted" style={{ marginBottom: 6 }} />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <span className="mono-tiny" style={{ flex: 1, minWidth: 0 }}>
              {statusText}
            </span>
            <button
              type="button"
              onClick={() => setSheetMode({ kind: 'new', itemId: item.id })}
              className="mono-cap"
              aria-label={`Record ${collection.vocab.visit}`}
              style={{
                fontSize: 8.5,
                letterSpacing: '0.2em',
                padding: '4px 8px',
                border:
                  mode === 'unstamped'
                    ? '1px dashed var(--vermilion)'
                    : '1px solid var(--ink-faint)',
                color: mode === 'unstamped' ? 'var(--vermilion)' : 'var(--ink)',
                background: 'transparent',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              + RECORD
            </button>
          </div>
        </div>
      </div>

      <StampSheet mode={sheetMode} onClose={() => setSheetMode(null)} />
    </>
  )
}
