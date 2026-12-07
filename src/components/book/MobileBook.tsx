'use client'

import { useRef } from 'react'
import { useRouter } from 'next/navigation'
import { getItem } from '@/engine/items'
import { useCollection } from '@/collections/context'
import { type Location, locationHref, nextLocation, prevLocation } from '@/lib/navigation'
import { usePageTurn } from '@/hooks/usePageTurn'
import { ItemPageView } from '@/components/passport/ItemPageView'
import { CoverFace } from './BookPages'

/*
 * Phone edition: the same passport, one page at a time.
 *
 * The closed cover is the home screen. Each item is a single leaf in
 * the phone layout. Pages turn about the left edge, like a passport
 * held in one hand:
 *
 *   forward  — the current page lifts and swings away to the left,
 *              revealing the next page already lying underneath.
 *   backward — the previous page swings back in from the left and
 *              settles on top of the current one.
 *
 * Swipe, the edge zones (on the framed tablet card) and the shared
 * arrow-key handler all just change the route; usePageTurn animates.
 */

const SWIPE_COMMIT = 56

export function MobileBook() {
  const collection = useCollection()
  const router = useRouter()
  const { shown, turn, settledOn, finish } = usePageTurn()
  // Start point plus the last point seen, so a gesture the browser
  // cancels mid-way (touchcancel, no touchend) can still be judged.
  const touch = useRef<{ x: number; y: number; lx: number; ly: number } | null>(null)

  const go = (loc: Location) => router.push(locationHref(collection, loc))

  function pageFor(loc: Location): React.ReactNode {
    if (loc.kind === 'item') {
      const item = getItem(collection, loc.itemId)
      if (item) {
        return <ItemPageView item={item} />
      }
    }
    return <CoverFace hint="Tap to open" />
  }

  // Forward: the old page is the leaf, the new one waits underneath.
  // Backward: the current page stays put, the previous one swings in.
  const base = turn ? (turn.dir === 'fwd' ? turn.to : turn.from) : shown
  const leaf = turn ? (turn.dir === 'fwd' ? turn.from : turn.to) : null
  const closed = settledOn.kind === 'cover'

  function onTouchStart(e: React.TouchEvent) {
    if (e.touches.length !== 1) {
      touch.current = null
      return
    }
    const { clientX: x, clientY: y } = e.touches[0]
    touch.current = { x, y, lx: x, ly: y }
  }
  function onTouchMove(e: React.TouchEvent) {
    if (!touch.current) return
    touch.current.lx = e.touches[0].clientX
    touch.current.ly = e.touches[0].clientY
  }
  function judge(endX: number, endY: number) {
    const start = touch.current
    touch.current = null
    if (!start) return
    const dx = endX - start.x
    const dy = endY - start.y
    if (Math.abs(dx) < SWIPE_COMMIT || Math.abs(dx) < Math.abs(dy) * 1.2) return
    go(dx < 0 ? nextLocation(collection, settledOn) : prevLocation(collection, settledOn))
  }
  function onTouchEnd(e: React.TouchEvent) {
    judge(e.changedTouches[0].clientX, e.changedTouches[0].clientY)
  }
  function onTouchCancel() {
    if (touch.current) judge(touch.current.lx, touch.current.ly)
  }

  return (
    <div className="mobile-book">
      <button
        type="button"
        aria-label="Previous page"
        className="edge-zone left"
        onClick={() => go(prevLocation(collection, settledOn))}
      >
        <span className="hint">‹</span>
      </button>
      <button
        type="button"
        aria-label="Next page"
        className="edge-zone right"
        onClick={() => go(nextLocation(collection, settledOn))}
      >
        <span className="hint">›</span>
      </button>

      <div
        className={`mb-stage ${closed ? 'is-closed' : ''}`}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchCancel}
        style={{ touchAction: 'pan-y' }}
      >
        <div
          className="mb-page"
          onClick={closed && !turn ? () => go(nextLocation(collection, settledOn)) : undefined}
        >
          {pageFor(base)}
        </div>

        {turn && leaf && (
          <div
            key={turn.key}
            className={`mb-leaf ${turn.dir}`}
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget) finish(turn.key)
            }}
            aria-hidden
          >
            <div className="mb-face front">
              {pageFor(leaf)}
              <div className="mb-shade" />
            </div>
            <div className={`mb-face back ${leaf.kind === 'cover' ? 'is-board' : ''}`} />
          </div>
        )}
      </div>
    </div>
  )
}
