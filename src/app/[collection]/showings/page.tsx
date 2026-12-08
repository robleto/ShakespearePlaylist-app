import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { Collection } from '@/engine/types'
import type { Production } from '@/types/production'
import { allProductions } from '@/lib/productions'
import { getCollection } from '@/collections'
import { getItem, itemsOf } from '@/engine/items'
import { itemHref } from '@/lib/navigation'
import { ProductionRow } from '@/components/showings/ProductionRow'

type Params = { collection: string }

export function generateMetadata({ params }: { params: Params }): Metadata {
  const c = getCollection(params.collection)
  return c?.showings ? { title: `${c.showings.title} · ${c.site.name}` } : {}
}
export const dynamic = 'force-dynamic' // "now playing" depends on today's date

type View = 'what' | 'where'

type Group = { key: string; title: string; items: Production[] }

function byItem(c: Collection, list: Production[]): Group[] {
  const order = new Map(itemsOf(c).map((p, i) => [p.id, i]))
  const groups = new Map<string, Production[]>()
  for (const p of list) groups.set(p.itemId, [...(groups.get(p.itemId) ?? []), p])
  return Array.from(groups.entries())
    .sort(([a], [b]) => (order.get(a) ?? 99) - (order.get(b) ?? 99))
    .map(([id, items]) => ({ key: id, title: getItem(c, id)?.title ?? id, items }))
}

function byPlace(_c: Collection, list: Production[]): Group[] {
  const groups = new Map<string, Production[]>()
  for (const p of list) groups.set(p.city, [...(groups.get(p.city) ?? []), p])
  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([city, items]) => ({ key: city, title: city, items }))
}

function Groups({
  c,
  groups,
  view,
  muted,
  focus,
}: {
  c: Collection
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
          id={view === 'what' ? `item-${g.key}` : undefined}
          className={view === 'what' && g.key === focus ? 'sh-group is-focus' : 'sh-group'}
        >
          <h3 className="sh-group-title">
            {view === 'what' ? <Link href={itemHref(c, g.key)}>{g.title}</Link> : g.title}
          </h3>
          <ul className="sh-list">
            {g.items.map((p, i) => (
              <ProductionRow
                key={`${p.itemId}-${p.venue}-${i}`}
                production={p}
                lead={
                  view === 'what' ? p.productionCompany : (getItem(c, p.itemId)?.title ?? p.itemId)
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
  params,
  searchParams,
}: {
  params: Params
  searchParams: { view?: string; item?: string }
}) {
  const c = getCollection(params.collection)
  const showings = c?.showings
  if (!c || !showings) notFound()
  const tabs: { key: View; label: string; blurb: string }[] = [
    { key: 'what', ...showings.byItem },
    { key: 'where', ...showings.byPlace },
  ]
  const view: View = searchParams.view === 'where' ? 'where' : 'what'
  const today = new Date().toISOString().slice(0, 10)
  const all = allProductions(showings.file)
  const current = all.filter((p) => p.endDate >= today)
  const closed = all.filter((p) => p.endDate < today).reverse()
  const group = (list: Production[]) => (view === 'what' ? byItem : byPlace)(c, list)
  const tab = tabs.find((t) => t.key === view)!
  const askedFor = searchParams.item ? getItem(c, searchParams.item) : undefined
  const unlisted = askedFor && !all.some((p) => p.itemId === askedFor.id)

  return (
    <main className="showings">
      <header className="sh-head">
        <div className="mono-cap sh-kicker">{showings.title}</div>
        <h1 className="play-title sh-title">{tab.label}</h1>
        <p className="play-sub sh-blurb">{tab.blurb}</p>
        <nav className="sh-tabs" aria-label="Showings view">
          {tabs.map((t) => (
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
        <Groups c={c} groups={group(current)} view={view} focus={askedFor?.id} />
      ) : (
        <p className="mono-tiny sh-empty">No productions on record yet</p>
      )}

      {closed.length > 0 && (
        <>
          <h2 className="sh-section">
            <span>Recently closed</span>
            <span>{String(closed.length).padStart(2, '0')}</span>
          </h2>
          <Groups c={c} groups={group(closed)} view={view} focus={askedFor?.id} muted />
        </>
      )}
    </main>
  )
}
