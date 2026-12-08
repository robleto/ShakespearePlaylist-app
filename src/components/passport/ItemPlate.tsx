import type { Item } from '@/engine/types'

export function ItemPlate({ item, withTicks = true }: { item: Item; withTicks?: boolean }) {
  if (!item.plate) {
    return <div className="plate placeholder">PLATE · TO BE COMMISSIONED</div>
  }
  return (
    <div className="plate">
      {withTicks && (
        <>
          <span className="crop-tick ct-tl" />
          <span className="crop-tick ct-tr" />
          <span className="crop-tick ct-bl" />
          <span className="crop-tick ct-br" />
        </>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.plate} alt={item.title} />
    </div>
  )
}
