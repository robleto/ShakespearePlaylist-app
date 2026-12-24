'use client'

import { useLayoutEffect, useRef } from 'react'

/*
 * A play title that fits its page. Cinzel's capitals run wide, so a
 * single long word ("Andronicus") can outrun the leaf at a size where a
 * longer title of short words fits fine; character count can't tell
 * those apart. Render at the full size, measure, and scale down by a
 * --fit factor until the widest word fits and the title holds to
 * `maxLines`. Callers keep their own size math (e.g. --pp-title-k) and
 * multiply by var(--fit, 1).
 */

const SOFT_FLOOR = 0.6 // smallest scale before a title may take an extra line
const MIN_FIT = 0.5

export function FitTitle({
  as: Tag = 'h1',
  size,
  maxLines = 2,
  oneLineFloor,
  className = 'play-title',
  style,
  children,
}: {
  as?: 'h1' | 'h2' | 'div'
  /** Font size before fitting, as a CSS length expression (no var(--fit)). */
  size: string
  maxLines?: number
  /** If set, first try to hold the title to one line, shrinking no
   *  smaller than this scale, before falling back to `maxLines`. */
  oneLineFloor?: number
  className?: string
  style?: React.CSSProperties
  children: string
}) {
  const ref = useRef<HTMLHeadingElement & HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let lastWidth = -1

    const fit = () => {
      const width = el.clientWidth
      if (!width || width === lastWidth) return // hidden edition, or nothing changed
      lastWidth = width
      const set = (k: number) => el.style.setProperty('--fit', String(k))

      set(1)
      const widthFit = el.scrollWidth > width + 1 ? width / el.scrollWidth : 1
      const lines = () => {
        const lh = parseFloat(getComputedStyle(el).lineHeight)
        return lh ? Math.round(el.getBoundingClientRect().height / lh) : 1
      }
      // Shrink from `start` until the widest word fits and the title
      // holds to `limit` lines, but no smaller than `floor`.
      const settle = (limit: number, floor: number, start: number) => {
        let k = Math.max(floor, Math.min(start, widthFit))
        set(k)
        while ((lines() > limit || el.scrollWidth > width + 1) && k > floor) {
          k = Math.max(floor, k - 0.04)
          set(k)
        }
        return lines() <= limit && el.scrollWidth <= width + 1
      }
      // Prefer `maxLines` at a readable size; on a cramped page, a long
      // title takes one more line rather than shrinking to a whisper.
      // The extra line comes at the soft floor, never larger, so a long
      // title is never set bigger than the shorter ones beside it.
      const oneLine = oneLineFloor != null && settle(1, oneLineFloor, 1)
      if (!oneLine && !settle(maxLines, SOFT_FLOOR, 1)) settle(maxLines + 1, MIN_FIT, SOFT_FLOOR)
    }

    fit()
    // Cinzel arriving changes every measurement; so does the page width.
    let alive = true
    document.fonts?.ready.then(() => {
      if (!alive) return
      lastWidth = -1
      fit()
    })
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    ro?.observe(el)
    return () => {
      alive = false
      ro?.disconnect()
    }
  }, [children, size, maxLines, oneLineFloor])

  return (
    <Tag
      ref={ref}
      className={className}
      style={{ ...style, fontSize: `calc(${size} * var(--fit, 1))` }}
    >
      {children}
    </Tag>
  )
}
