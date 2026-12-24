'use client'

import { useState } from 'react'
import type { Stamp } from '@/types/stamp'
import type { Item } from '@/engine/types'
import { useCollection } from '@/collections/context'
import { usePlaybook } from '@/hooks/usePlaybook'
import { deriveMode, statusLine } from '@/lib/stamps'
import { useStampLanding } from '@/hooks/useStampLanding'
import { PageRunner } from './PageRunner'
import { ItemIcon, ItemWatermark } from './ItemPlate'
import { SpecBlock } from './SpecBlock'
import { AnnotQuotes } from './AnnotQuotes'
import { FitTitle } from './FitTitle'
import { FindShowingLink } from './FindShowingLink'
import { StampOverlay } from './StampOverlay'
import { StampSheet } from './StampSheet'
import { StampCluster } from '@/components/book/StampCluster'
import { ShowingAlert } from './ShowingAlert'
import { useShowingsFor } from '@/hooks/useShowings'

type SheetMode = { kind: 'new'; itemId: string } | { kind: 'edit'; stamp: Stamp } | null

export function ItemPageView({ item }: { item: Item }) {
  const collection = useCollection()
  const { stampsForItem } = usePlaybook()
  const stamps = stampsForItem(item.id)
  const mode = deriveMode(stamps)
  const [sheetMode, setSheetMode] = useState<SheetMode>(null)

  const landingId = useStampLanding(stamps)
  const showings = useShowingsFor(collection.showings?.file, item.id)
  const alert = mode === 'unstamped' && showings.length > 0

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

        {/* The play's mark beside its title lines, the subtitle under
            the title; the middle of the leaf is left to the stamps. */}
        <div className="pp-head">
          <ItemIcon item={item} />
          <FitTitle
            size="35px * var(--pp-title-k, 1)"
            oneLineFloor={0.8}
            className="play-title pp-head-title"
            style={{ margin: 0 }}
          >
            {item.title}
          </FitTitle>
          <div className="play-sub pp-head-sub">{item.subtitle}</div>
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
          <ItemWatermark item={item} />
          {mode === 'unstamped' ? (
            <StampOverlay
              onRecord={() => setSheetMode({ kind: 'new', itemId: item.id })}
              label={`Record ${collection.vocab.visit}`}
            />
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

        {alert && <ShowingAlert itemId={item.id} showings={showings} />}

        <div className="dotted" style={{ margin: '2px 0 10px' }} />

        <SpecBlock item={item} />

        <div className="dotted" style={{ margin: '10px 0' }} />

        {/* Whichever block lands here takes whatever vertical space
            remains and scrolls internally if it overflows. Keeps the
            page-as-leaf bounded; user scrolls the section, not the leaf. */}
        <div className="pp-lines">
          {mode === 'unstamped' && collection.showings && !alert && (
            <div className="find-showing-wrap" style={{ marginBottom: 10 }}>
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
          </div>
        </div>
      </div>

      <StampSheet mode={sheetMode} onClose={() => setSheetMode(null)} />
    </>
  )
}
