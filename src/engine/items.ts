import { collection } from '@/collections'
import type { Item } from './types'

/** Every item in book order. */
export const ITEMS: Item[] = [...collection.items].sort((a, b) => a.pageNumber - b.pageNumber)

export function getItem(id: string): Item | undefined {
  return ITEMS.find((i) => i.id === id)
}

export function getItemByPage(page: number): Item | undefined {
  return ITEMS.find((i) => i.pageNumber === page)
}

export function categoryLabel(item: Item): string {
  return collection.categories.find((c) => c.key === item.category)?.label ?? item.category
}
