import type { Collection, Item } from './types'

const sorted = new WeakMap<Collection, Item[]>()

/** Every item in book order. */
export function itemsOf(c: Collection): Item[] {
  let list = sorted.get(c)
  if (!list) {
    list = [...c.items].sort((a, b) => a.pageNumber - b.pageNumber)
    sorted.set(c, list)
  }
  return list
}

export function getItem(c: Collection, id: string): Item | undefined {
  return itemsOf(c).find((i) => i.id === id)
}

export function getItemByPage(c: Collection, page: number): Item | undefined {
  return itemsOf(c).find((i) => i.pageNumber === page)
}

export function categoryLabel(c: Collection, item: Item): string {
  return c.categories.find((k) => k.key === item.category)?.label ?? item.category
}
