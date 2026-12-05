'use client'

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Stamp } from '@/types/stamp'
import { PLAYS, getPlay } from '@/lib/plays'
import {
  type Location,
  locationHref,
  locationIndex,
  nextLocation,
  prevLocation,
} from '@/lib/navigation'
import { usePageTurn } from '@/hooks/usePageTurn'
import { StampSheet } from '@/components/passport/StampSheet'
import { CoverFace, PlayDetailsPage, PlayRegisterPage } from './BookPages'

/*
 * Desktop edition: the playbook as a physical two-page book.
 *
 * The route stays the source of truth (see usePageTurn), so keyboard
 * arrows, the index sheet and deep links all drive the same page turn.
 * When the route changes we animate one leaf across the spine:
 *
 *   forward  — a leaf sits on the right half (front = old right page,
 *              back = new left page) and rotates -180° about the spine.
 *   backward — a leaf sits on the left half (front = old left page,
 *              back = new right page) and rotates +180° about the spine.
 *
 * Underneath the leaf, the static halves already show whatever will be
 * revealed, so committing at animation end is seamless.
 */

type SheetMode = { kind: 'new'; playId: string } | { kind: 'edit'; stamp: Stamp } | null

export function DesktopBook() {
  const router = useRouter()
  const { shown, turn: flip, settledOn, finish } = usePageTurn()
  const [sheetMode, setSheetMode] = useState<SheetMode>(null)

  const onRecord = useCallback((playId: string) => setSheetMode({ kind: 'new', playId }), [])
  const onEdit = useCallback((stamp: Stamp) => setSheetMode({ kind: 'edit', stamp }), [])
  const closeSheet = useCallback(() => setSheetMode(null), [])

  function leftOf(loc: Location): React.ReactNode {
    if (loc.kind === 'cover') return null
    const play = getPlay(loc.playId)
    return play ? <PlayDetailsPage play={play} /> : null
  }
  function rightOf(loc: Location): React.ReactNode {
    if (loc.kind === 'cover') return <CoverFace />
    const play = getPlay(loc.playId)
    if (!play) return <CoverFace />
    return <PlayRegisterPage play={play} onRecord={onRecord} onEdit={onEdit} />
  }

  const closed = settledOn.kind === 'cover'

  const baseLeft = flip ? leftOf(flip.dir === 'fwd' ? flip.from : flip.to) : leftOf(shown)
  const baseRight = flip ? rightOf(flip.dir === 'fwd' ? flip.to : flip.from) : rightOf(shown)

  const counter =
    settledOn.kind === 'cover'
      ? 'Cover'
      : `${String(locationIndex(settledOn)).padStart(2, '0')} / ${PLAYS.length}`

  const go = (loc: Location) => router.push(locationHref(loc))

  return (
    <div className="desktop-book" aria-label="Playbook">
      <div className={`book ${closed ? 'is-closed' : 'is-open'}`}>
        <div className="book-case" aria-hidden />

        <div className="book-half book-left">{baseLeft}</div>
        <div
          className="book-half book-right"
          onClick={closed && !flip ? () => go(nextLocation(settledOn)) : undefined}
        >
          {baseRight}
        </div>
        {!closed && <div className="book-gutter" aria-hidden />}

        {flip && (
          <div
            key={flip.key}
            className={`book-leaf ${flip.dir}`}
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget) finish(flip.key)
            }}
            aria-hidden
          >
            <div className="leaf-face front">
              {flip.dir === 'fwd' ? rightOf(flip.from) : leftOf(flip.from)}
              <div className="leaf-shade" />
            </div>
            <div className="leaf-face back">
              {flip.dir === 'fwd' ? leftOf(flip.to) : rightOf(flip.to)}
              <div className="leaf-shade" />
            </div>
          </div>
        )}

        <button
          type="button"
          className="book-nav prev"
          aria-label="Previous page"
          onClick={() => go(prevLocation(settledOn))}
          hidden={closed}
        >
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M10 3 5 8l5 5" />
          </svg>
        </button>
        <button
          type="button"
          className="book-nav next"
          aria-label={closed ? 'Open book' : 'Next page'}
          onClick={() => go(nextLocation(settledOn))}
        >
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="m6 3 5 5-5 5" />
          </svg>
        </button>
      </div>

      <div className="book-counter mono-cap" aria-live="polite">
        {counter}
      </div>

      <StampSheet mode={sheetMode} onClose={closeSheet} />
    </div>
  )
}
