'use client'

import { useLayoutEffect, useReducer, useRef } from 'react'
import { FindShowingLink } from '@/components/passport/FindShowingLink'
import type { Play, PlayGenre } from '@/types/play'
import type { Stamp } from '@/types/stamp'
import { PLAYS, formatRuntime } from '@/lib/plays'
import { usePlaybook } from '@/hooks/usePlaybook'
import { useStampLanding } from '@/hooks/useStampLanding'
import { deriveMode, formatRole, formatStampDate, formatVenue, statusLine } from '@/lib/stamps'
import { AnnotQuotes } from '@/components/passport/AnnotQuotes'
import { StampAwaiting } from '@/components/passport/Stamp'
import { PlaybookSeal } from '@/components/passport/PlaybookSeal'
import { FitTitle } from '@/components/passport/FitTitle'
import { PageRunner } from '@/components/passport/PageRunner'
import { StampCluster } from './StampCluster'

const pad = (n: number) => String(n).padStart(2, '0')

const GENRE_LABEL: Record<PlayGenre, string> = {
  tragedy: 'Tragedy',
  comedy: 'Comedy',
  history: 'History',
  romance: 'Romance',
  apocrypha: 'Apocrypha',
}

/* ── Closed-book cover: laid out like a passport ───────────────── */

/*
 * Progress, foil-stamped on the cover: one tick per play in book order,
 * filled once that play has been attested, and the count beneath.
 */
function CoverProgress() {
  const { stamps } = usePlaybook()
  const seen = new Set(stamps.map((s) => s.playId))
  const ordered = [...PLAYS].sort((a, b) => a.pageNumber - b.pageNumber)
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
    </div>
  )
}

export function CoverFace({ hint }: { hint?: string }) {
  return (
    <div className="book-cover">
      <div className="book-cover-head">
        <div className="book-cover-nation-sub">Productions of</div>
        <div className="book-cover-nation">Shakespeare</div>
      </div>
      <div className="book-cover-mid">
        <div className="book-cover-seal">
          <PlaybookSeal size={168} />
        </div>
        <CoverProgress />
      </div>
      <div className="book-cover-doc">
        <div className="book-cover-word">Passport</div>
        <div className="book-cover-sub">Experience Stamps</div>
        {hint && <div className="book-cover-hint">{hint}</div>}
      </div>
    </div>
  )
}

/* ── Left leaf: the data page ──────────────────────────────────── */

/** Machine-readable zone, built only from the play's own fields. */
function mrzLines(play: Play): [string, string] {
  const clean = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/['’]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '<')
      .replace(/^<|<$/g, '')
  const l1 = `PV<SPB${clean(play.title)}<<${clean(play.subtitle)}`.padEnd(44, '<').slice(0, 44)
  const l2 = [
    clean(play.serial).replace(/</g, ''),
    String(play.yearWritten),
    play.genre.slice(0, 3).toUpperCase(),
    `A${play.acts}`,
    `C${pad(play.characterCount)}`,
    `R${play.approximateRuntime}`,
  ]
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
 * Acts, folio and source are the first to go when room runs short: if
 * the notable lines would have to scroll, the data page drops them.
 *
 * The answer depends only on the play and the leaf height, so it is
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

function useRoomForLines(playId: string) {
  const leafRef = useRef<HTMLDivElement>(null)
  const linesRef = useRef<HTMLDivElement>(null)
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const key = `${playId}@${leafHeight}`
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

export function PlayDetailsPage({ play }: { play: Play }) {
  const [l1, l2] = mrzLines(play)
  const { leafRef, linesRef, fit } = useRoomForLines(play.id)
  return (
    <div className="page leaf leaf-left" ref={leafRef} data-fit={fit}>
      <PageRunner page={play.pageNumber} total={PLAYS.length} />
      <div className="chrome-line thin" style={{ marginTop: 6 }} />

      <FitTitle as="h2" size="56px" style={{ margin: '22px 0 0' }}>
        {play.title}
      </FitTitle>
      <div className="play-sub" style={{ fontSize: 19, marginTop: 6 }}>
        {play.subtitle}
      </div>

      <div className="dp-grid">
        <Field k="Class." v={GENRE_LABEL[play.genre]} />
        <Field k="Year writ." v={play.yearWritten} />
        <Field k="Cast" v={`${play.characterCount} speaking parts`} />
        <Field k="Runtime" v={`≈ ${formatRuntime(play.approximateRuntime)} uncut`} />
        {fit !== 'tight' && (
          <>
            <Field k="Acts" v={play.acts} />
            <Field k="Folio" v={play.folioLabel} />
            <Field k="Source" v={play.source} wide />
          </>
        )}
      </div>

      <div className="leaf-scroll" ref={linesRef}>
        <AnnotQuotes quotes={play.notableLines} refs={play.notableLineRefs} />
      </div>

      <div className="mrz" aria-hidden>
        <div>{l1}</div>
        <div>{l2}</div>
      </div>
    </div>
  )
}

/* ── Right leaf: the visa page ─────────────────────────────────── */

export function PlayRegisterPage({
  play,
  onRecord,
  onEdit,
}: {
  play: Play
  onRecord: (playId: string) => void
  onEdit: (stamp: Stamp) => void
}) {
  const { stampsForPlay } = usePlaybook()
  const stamps = stampsForPlay(play.id)
  const mode = deriveMode(stamps)
  const landingId = useStampLanding(stamps)

  return (
    <div className="page leaf leaf-right">
      <div className="runner">
        <span className="spaced">Visas · Viewings</span>
        <span className="spaced register-runner-title">{play.title}</span>
      </div>
      <div className="chrome-line thin" style={{ marginTop: 6 }} />

      <div className="stamp-zone">
        {stamps.length === 0 ? (
          <div
            className="stamp-slot"
            style={{ left: '50%', top: '46%', transform: 'translate(-50%, -50%) rotate(-6deg)' }}
          >
            <StampAwaiting />
          </div>
        ) : (
          <StampCluster
            play={play}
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
            No viewings on record
            <div style={{ marginTop: 10 }}>
              <FindShowingLink playId={play.id} />
            </div>
          </div>
        ) : (
          <ol className="ledger">
            {stamps.map((s, i) => (
              <li key={s.id}>
                <button type="button" className="ledger-row" onClick={() => onEdit(s)}>
                  <span className="ledger-num">{pad(i + 1)}</span>
                  <span className="ledger-date">{formatStampDate(s.date) || 'UNDATED'}</span>
                  <span className="ledger-body">
                    <span className="ledger-co">{s.productionCompany || 'Company unrecorded'}</span>
                    <span className="ledger-meta">
                      {[formatVenue(s), formatRole(s)].filter(Boolean).join(' · ') || '—'}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="leaf-foot">
        <div className="dotted" style={{ marginBottom: 8 }} />
        <div className="leaf-foot-row">
          <span className="mono-tiny" style={{ flex: 1, minWidth: 0 }}>
            {statusLine(mode, stamps.length)}
          </span>
          <button
            type="button"
            onClick={() => onRecord(play.id)}
            className={`mono-cap record-btn ${mode === 'unstamped' ? 'is-empty' : ''}`}
          >
            + Record viewing
          </button>
        </div>
      </div>
    </div>
  )
}
