import { notFound } from 'next/navigation'
import { ITEMS, getItem } from '@/engine/items'
import { ItemPageView } from '@/components/passport/ItemPageView'

export function generateStaticParams() {
  return ITEMS.map((item) => ({ id: item.id }))
}

export default function ItemPage({ params }: { params: { id: string } }) {
  const item = getItem(params.id)
  if (!item) notFound()
  return <ItemPageView item={item} />
}
