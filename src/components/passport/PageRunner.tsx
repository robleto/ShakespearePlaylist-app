import { HOLDER } from '@/lib/holder'
import { useCollection } from '@/collections/context'

type PageRunnerProps = {
  page: number
  total?: number
}

export function PageRunner({ page, total }: PageRunnerProps) {
  const collection = useCollection()
  const count = total ?? collection.items.length
  return (
    <div className="runner">
      <span className="spaced">{HOLDER.name}</span>
      <span className="spaced">
        {String(page).padStart(2, '0')} / {count}
      </span>
    </div>
  )
}
