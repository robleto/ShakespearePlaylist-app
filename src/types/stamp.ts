import type { VisitFields } from '@/engine/types'

export type StampSource = 'manual' | 'ai-chat'

export type Stamp = {
  id: string
  itemId: string
  /** Year minimum; partial dates allowed. One of: "YYYY", "YYYY-MM", "YYYY-MM-DD". */
  date: string
  /** The collection's visit fields; empty values are left out. */
  fields: VisitFields
  notes?: string
  createdAt: string
  /** Last local edit (ISO). The newer edit wins when two devices disagree. */
  updatedAt: string
  /** Set on a deleted stamp still waiting to tell the server; hidden from the book. */
  deletedAt?: string
  source: StampSource
}

export type StampDraft = Omit<Stamp, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>
