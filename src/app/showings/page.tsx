import Link from 'next/link'
import type { Metadata } from 'next'
import type { Production } from '@/types/production'
import { allProductions } from '@/lib/productions'
import { collection } from '@/collections'
import { ITEMS, getItem } from '@/engine/items'
import { itemHref } from '@/lib/navigation'
import { ProductionRow } from '@/components/showings/ProductionRow'

const { showings } = collection

export const metadata: Metadata = { title: `${showings.title} · ${collection.site.name}` }
export const dynamic = 'force-dynamic' // "now playing" depends on today's date

type View = 'what' | 'where'

const TABS: { key: View; label: string; blurb: string }[] = [
  { key: 'what', ...showings.byItem },
  { key: 'where', ...showings.byPlace },
]

type Group = { key: string; title: string; items: Production[] }

function byPlay(list: Production[]): Group[] {
  const order = new Map(ITEMS.map((p, i) => [p.id, i]))
  const groups = new Map<string, Production[]>()
  for (const p of list) groups.set(p.playId, [...(groups.get(p.playId) ?? []), p])
  return Array.from(groups.entries())
    .sort(([a], [b]) => (order.get(a) ?? 99) - (order.get(b) ?? 99))
    .map(([id, items]) => ({ key: id, title: getItem(id)?.title ?? id, items }))
}

function byPlace(list: Production[]): Group[] {
  const groups = new Map<string, Production[]>()
  for (const p of list) groups.set(p.city, [...(groups.get(p.city) ?? []), p])
  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([city, items]) => ({ key: city, title: city, items }))
}

function Groups({
  groups,
  view,
  muted,
  focus,
}: {
  groups: Group[]
  view: View
  muted?: boolean
  focus?: string
}) {
  return (
    <div className={muted ? 'sh-groups is-muted' : 'sh-groups'}>
      {groups.map((g) => (
        <section
          key={g.key}
          id={view === 'what' ? `play-${g.key}` : undefined}
          className={view === 'what' && g.key === focus ? 'sh-group is-focus' : 'sh-group'}
        >
          <h3 className="sh-group-title">
            {view === 'what' ? <Link href={itemHref(g.key)}>{g.title}</Link> : g.title}
          </h3>
          <ul className="sh-list">
            {g.items.map((p, i) => (
              <ProductionRow
                key={`${p.playId}-${p.venue}-${i}`}
                production={p}
                lead={
                  view === 'what' ? p.productionCompany : (getItem(p.playId)?.title ?? p.playId)
                }
                sub={
                  view === 'what' ? `${p.venue} · ${p.city}` : `${p.productionCompany} · ${p.venue}`
                }
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export default function ShowingsPage({
  searchParams,
}: {
  searchParams: { view?: string; play?: string }
}) {
  const view: View = searchParams.view === 'where' ? 'where' : 'what'
  const today = new Date().toISOString().slice(0, 10)
  const all = allProductions()
  const current = all.filter((p) => p.endDate >= today)
  const closed = all.filter((p) => p.endDate < today).reverse()
  const group = view === 'what' ? byPlay : byPlace
  const tab = TABS.find((t) => t.key === view)!
  const askedFor = searchParams.play ? getItem(searchParams.play) : undefined
  const unlisted = askedFor && !all.some((p) => p.playId === askedFor.id)

  return (
    <main className="showings">
      <header className="sh-head">
        <div className="mono-cap sh-kicker">{showings.title}</div>
        <h1 className="play-title sh-title">{tab.label}</h1>
        <p className="play-sub sh-blurb">{tab.blurb}</p>
        <nav className="sh-tabs" aria-label="Showings view">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={t.key === 'what' ? '/showings' : `/showings?view=${t.key}`}
              aria-current={t.key === view ? 'page' : undefined}
              className="sh-tab"
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </header>

      {unlisted && (
        <p className="sh-notice">
          No listings yet for <em>{askedFor.title}</em>. Here is what else is on.
        </p>
      )}

      <h2 className="sh-section">
        <span>Now &amp; upcoming</span>
        <span>{String(current.length).padStart(2, '0')}</span>
      </h2>
      {current.length ? (
        <Groups groups={group(current)} view={view} focus={askedFor?.id} />
      ) : (
        <p className="mono-tiny sh-empty">No productions on record yet</p>
      )}

      {closed.length > 0 && (
        <>
          <h2 className="sh-section">
            <span>Recently closed</span>
            <span>{String(closed.length).padStart(2, '0')}</span>
          </h2>
          <Groups groups={group(closed)} view={view} focus={askedFor?.id} muted />
        </>
      )}
    </main>
  )
}
