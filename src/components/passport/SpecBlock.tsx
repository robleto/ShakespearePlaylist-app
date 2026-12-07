import type { Item } from '@/engine/types'
import { collection } from '@/collections'

/* The phone leaf is always short on room, so it carries only the
 * collection's core spec rows. Rows marked `extra` live on the desktop
 * data page, which drops them too when the lines need room. */
export function SpecBlock({ item }: { item: Item }) {
  return (
    <div className="spec">
      {collection.spec
        .filter((row) => !row.extra)
        .map((row) => (
          <Row key={row.label} k={row.label}>
            {row.value(item)}
          </Row>
        ))}
    </div>
  )
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="row">
      <span className="k">{k}</span>
      <span className="v">{children}</span>
    </div>
  )
}
