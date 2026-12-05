'use client'

import { useState } from 'react'
import type { Stamp } from '@/types/stamp'
import type { Play } from '@/types/play'
import { usePlaybook } from '@/hooks/usePlaybook'
import { deriveMode, statusLine } from '@/lib/stamps'
import { useStampLanding } from '@/hooks/useStampLanding'
import { PageRunner } from './PageRunner'
import { PlayPlate } from './PlayPlate'
import { SpecBlock } from './SpecBlock'
import { AnnotQuotes } from './AnnotQuotes'
import { FindShowingLink } from './FindShowingLink'
import { StampOverlay } from './StampOverlay'
import { StampSheet } from './StampSheet'
import { StampCluster } from '@/components/book/StampCluster'

type SheetMode = { kind: 'new'; playId: string } | { kind: 'edit'; stamp: Stamp } | null

export function PlayPageView({ play }: { play: Play }) {
  const { stampsForPlay } = usePlaybook()
  const stamps = stampsForPlay(play.id)
  const mode = deriveMode(stamps)
  const [sheetMode, setSheetMode] = useState<SheetMode>(null)

  const landingId = useStampLanding(stamps)

  function openEdit(stampId: string) {
    const target = stamps.find((s) => s.id === stampId)
    if (target) setSheetMode({ kind: 'edit', stamp: target })
  }

  const statusText = statusLine(mode, stamps.length)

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
        <PageRunner page={play.pageNumber} />
        <div className="chrome-line thin" style={{ marginTop: 6 }} />

        <h1
          className="play-title"
          style={{
            fontSize: `calc(${play.title.length > 18 ? 38 : 46}px * var(--pp-title-k, 1))`,
            margin: '14px 0 0',
          }}
        >
          {play.title}
        </h1>
        <div className="play-sub" style={{ fontSize: 16, marginTop: 2 }}>
          {play.subtitle}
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
          {/* The plate lives inside the stamps once the play is attested,
              so it shows exactly once: on the bare page while awaiting,
              in ink on every stamp after. */}
          {mode === 'unstamped' ? (
            <>
              <PlayPlate play={play} />
              <StampOverlay mode={mode} stamps={[]} onEdit={openEdit} landingId={landingId} />
            </>
          ) : (
            <StampCluster
              play={play}
              stamps={stamps}
              landingId={landingId}
              onEdit={(s) => openEdit(s.id)}
              scales={[1.05, 0.92, 0.82, 0.74]}
            />
          )}
        </div>

        <div className="dotted" style={{ margin: '2px 0 10px' }} />

        <SpecBlock play={play} />

        <div className="dotted" style={{ margin: '10px 0' }} />

        {/* Whichever block lands here takes whatever vertical space
            remains and scrolls internally if it overflows. Keeps the
            page-as-leaf bounded; user scrolls the section, not the leaf. */}
        <div className="pp-lines">
          {mode === 'unstamped' && (
            <div style={{ marginBottom: 10 }}>
              <FindShowingLink playId={play.id} />
            </div>
          )}
          <AnnotQuotes quotes={play.notableLines} refs={play.notableLineRefs} />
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
              onClick={() => setSheetMode({ kind: 'new', playId: play.id })}
              className="mono-cap"
              aria-label="Record viewing"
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
