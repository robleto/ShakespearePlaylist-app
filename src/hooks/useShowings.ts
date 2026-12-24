'use client'

import { useEffect, useState } from 'react'
import type { Production, ProductionsFile } from '@/types/production'

/*
 * The listings file, fetched once per page load and shared: the same
 * static file /showings reads on the server (public/<file>).
 */
const cache = new Map<string, Promise<Production[]>>()

function load(file: string): Promise<Production[]> {
  let hit = cache.get(file)
  if (!hit) {
    hit = fetch(`/${file}`)
      .then(async (r): Promise<Production[]> => {
        if (!r.ok) return []
        const f = (await r.json()) as Partial<ProductionsFile>
        return f.productions ?? []
      })
      .catch(() => [])
    cache.set(file, hit)
  }
  return hit
}

/** "2026-12-24", local time. */
function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Productions of an item that are running now or still to open, soonest first. */
export function useShowingsFor(file: string | undefined, itemId: string): Production[] {
  const [list, setList] = useState<Production[]>([])
  useEffect(() => {
    if (!file) return
    let live = true
    void load(file).then((all) => {
      if (!live) return
      const now = today()
      setList(
        all
          .filter((p) => p.itemId === itemId && p.endDate >= now)
          .sort((a, b) => a.startDate.localeCompare(b.startDate))
      )
    })
    return () => {
      live = false
    }
  }, [file, itemId])
  return list
}

export function isRunning(p: Production): boolean {
  const now = today()
  return p.startDate <= now && p.endDate >= now
}
