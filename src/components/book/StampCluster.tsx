'use client'

import type { Item } from '@/engine/types'
import type { Stamp } from '@/types/stamp'
import { formatStampDate } from '@/lib/stamps'
import { useCollection } from '@/collections/context'
import { PassportStamp, STAMP_INKS, STAMP_VARIANTS } from './PassportStamp'

/*
 * An item's visits as passport stamps, scattered across whatever
 * positioned box the caller provides. Shared by the desktop visa page
 * and the phone leaf so a viewing always carries the same shape, ink
 * and position on both.
 *
 * The first recorded viewing gets the full stamp (title, theatre, date,
 * plate); every later one is a compact stamp (theatre, city, year) so
 * the page isn't the same plate over and over.
 */

type Slot = { x: number; y: number; r: number }

// Centre points (percent of the box) and tilt for 1–4 impressions.
const SLOTS: Record<number, Slot[]> = {
  1: [{ x: 50, y: 48, r: -6 }],
  2: [
    { x: 36, y: 42, r: -7 },
    { x: 72, y: 70, r: 8 },
  ],
  3: [
    { x: 34, y: 40, r: -7 },
    { x: 76, y: 26, r: 9 },
    { x: 72, y: 76, r: -5 },
  ],
  4: [
    { x: 32, y: 40, r: -7 },
    { x: 76, y: 22, r: 9 },
    { x: 78, y: 62, r: -5 },
    { x: 42, y: 84, r: 4 },
  ],
}

export const MAX_SHOWN_STAMPS = 4

export function stampLook(item: Item, i: number) {
  return {
    variant: STAMP_VARIANTS[(item.pageNumber + i * 2) % STAMP_VARIANTS.length],
    ink: STAMP_INKS[(item.pageNumber * 2 + i) % STAMP_INKS.length],
  }
}

export function StampCluster({
  item,
  stamps,
  landingId,
  onEdit,
  scales,
}: {
  item: Item
  stamps: Stamp[]
  landingId?: string | null
  onEdit: (stamp: Stamp) => void
  /** Scale for 1, 2, 3 and 4 stamps — sized to the box they sit in. */
  scales: [number, number, number, number]
}) {
  const collection = useCollection()
  const shown = stamps.slice(0, MAX_SHOWN_STAMPS)
  if (shown.length === 0) return null
  const slots = SLOTS[shown.length]
  const scale = scales[shown.length - 1]

  return (
    <>
      {shown.map((s, i) => {
        const slot = slots[i]
        const look = stampLook(item, i)
        const face = collection.visit.face(s.fields, item)
        return (
          <button
            key={s.id}
            type="button"
            aria-label={`Edit ${collection.vocab.visit} ${i + 1}`}
            onClick={() => onEdit(s)}
            className="stamp-slot"
            style={{
              left: `${slot.x}%`,
              top: `${slot.y}%`,
              transform: `translate(-50%, -50%) rotate(${slot.r}deg) scale(calc(${scale} * var(--stamp-k, 1)))`,
              zIndex: i + 1,
            }}
          >
            <span
              className={s.id === landingId ? 'stamp-landing' : undefined}
              style={{ display: 'block' }}
            >
              <PassportStamp
                variant={look.variant}
                tier={i === 0 ? 'full' : 'compact'}
                ink={look.ink}
                title={item.title}
                place={face.place}
                city={face.locale}
                date={formatStampDate(s.date).replace(/·/g, ' ')}
                year={/^\d{4}/.test(s.date) ? s.date.slice(0, 4) : ''}
                plate={item.plate}
              />
            </span>
          </button>
        )
      })}
    </>
  )
}
