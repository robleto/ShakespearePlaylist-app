'use client'

import { useEffect, useReducer } from 'react'
import { usePathname } from 'next/navigation'
import { type Location, locationFromPath, locationIndex } from '@/lib/navigation'

/*
 * Page-turn state shared by the phone and desktop books.
 *
 * The route is the source of truth (/ = closed cover, /play/[id] = that
 * play). When it changes we hold the old location long enough to animate
 * one leaf turning, then commit. A new turn while one is mid-air lands
 * the current one instantly and starts the next from where it was headed.
 */

export type TurnDir = 'fwd' | 'back'
export type Turn = { from: Location; to: Location; dir: TurnDir; key: number }
type State = { shown: Location; turn: Turn | null; seq: number }
type Action = { type: 'nav'; to: Location } | { type: 'done'; key: number }

const sameLoc = (a: Location, b: Location) =>
  a.kind === b.kind && (a.kind === 'cover' || (b.kind === 'item' && a.itemId === b.itemId))

function reducer(state: State, action: Action): State {
  if (action.type === 'done') {
    if (!state.turn || state.turn.key !== action.key) return state
    return { ...state, shown: state.turn.to, turn: null }
  }
  const current = state.turn ? state.turn.to : state.shown
  if (sameLoc(current, action.to)) return state
  const dir: TurnDir = locationIndex(action.to) > locationIndex(current) ? 'fwd' : 'back'
  const seq = state.seq + 1
  return { shown: current, turn: { from: current, to: action.to, dir, key: seq }, seq }
}

export function usePageTurn() {
  const pathname = usePathname()
  const target = locationFromPath(pathname)
  const [state, dispatch] = useReducer(reducer, target, (t) => ({ shown: t, turn: null, seq: 0 }))

  const targetKey = target.kind === 'cover' ? 'cover' : target.itemId
  useEffect(() => {
    dispatch({ type: 'nav', to: locationFromPath(pathname) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey])

  const { shown, turn } = state
  return {
    shown,
    turn,
    /** Where the book is, or is headed if a leaf is mid-turn. */
    settledOn: turn ? turn.to : shown,
    /** Call from the leaf's own animationend. */
    finish: (key: number) => dispatch({ type: 'done', key }),
  }
}
