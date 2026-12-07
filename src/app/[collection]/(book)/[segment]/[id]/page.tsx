import { notFound } from 'next/navigation'
import { getCollection } from '@/collections'
import { getItem, itemsOf } from '@/engine/items'
import { ItemPageView } from '@/components/passport/ItemPageView'

type Params = { collection: string; segment: string; id: string }

export function generateStaticParams({ params }: { params: { collection: string } }) {
  const c = getCollection(params.collection)
  if (!c) return []
  return itemsOf(c).map((item) => ({ segment: c.itemSegment, id: item.id }))
}

export default function ItemPage({ params }: { params: Params }) {
  const c = getCollection(params.collection)
  if (!c || params.segment !== c.itemSegment) notFound()
  const item = getItem(c, params.id)
  if (!item) notFound()
  return <ItemPageView item={item} />
}
