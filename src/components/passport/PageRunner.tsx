'use client'

import { usePlaybook } from '@/hooks/usePlaybook'
import { useCollection } from '@/collections/context'

type PageRunnerProps = {
  page: number
  total?: number
}

export function PageRunner({ page, total }: PageRunnerProps) {
  const collection = useCollection()
  const { account } = usePlaybook()
  const count = total ?? collection.items.length
  return (
    <div className="runner">
      <span className="spaced">{account?.holderName ?? ''}</span>
      <span className="spaced">
        {String(page).padStart(2, '0')} / {count}
      </span>
    </div>
  )
}
