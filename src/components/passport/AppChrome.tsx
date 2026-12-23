'use client'

import { useCallback, useState } from 'react'
import { IndexSheet } from './IndexSheet'
import { StampSheet, type StampSheetMode } from './StampSheet'
import { DeviceOnlyNotice } from './DeviceOnlyNotice'
import { itemIdFromPath, locationFromPath, locationIndex } from '@/lib/navigation'
import { itemsOf } from '@/engine/items'
import { useCollection } from '@/collections/context'
import { useBookPath } from '@/hooks/useBookNav'

/*
 * The book's own controls: open the index, record a visit.
 *
 * Phones: a slim strip under the page. Wider screens: one small pill
 * under the book that also carries the page counter. Going home is the
 * site header's job (and a swipe back), so it has no button here.
 *
 * Record is the one way in to the intake. On an item's page it opens
 * for that item; on the cover no item is chosen and the words name it.
 */
export function AppChrome() {
  const [indexOpen, setIndexOpen] = useState(false)
  const [intake, setIntake] = useState<StampSheetMode>(null)
  const closeIntake = useCallback(() => setIntake(null), [])
  const collection = useCollection()
  const path = useBookPath()
  const currentItemId = itemIdFromPath(collection, path)
  const loc = locationFromPath(collection, path)
  const counter =
    loc.kind === 'cover'
      ? 'Cover'
      : `${String(locationIndex(collection, loc)).padStart(2, '0')} / ${itemsOf(collection).length}`

  return (
    <>
      <DeviceOnlyNotice />
      <nav aria-label="Passport" className="book-dock">
        <button type="button" className="dock-btn dock-index" onClick={() => setIndexOpen(true)}>
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M2 4h12M2 8h12M2 12h8" />
          </svg>
          Index
        </button>
        <span className="dock-counter" aria-live="polite">
          {counter}
        </span>
        <button
          type="button"
          className="dock-btn dock-record"
          onClick={() => setIntake({ kind: 'new', itemId: currentItemId })}
        >
          <span aria-hidden>+</span> Record {collection.vocab.visit}
        </button>
      </nav>
      <IndexSheet
        open={indexOpen}
        onClose={() => setIndexOpen(false)}
        currentItemId={currentItemId}
      />
      <StampSheet mode={intake} onClose={closeIntake} />
    </>
  )
}
