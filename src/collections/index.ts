import type { Collection } from '@/engine/types'
import { shakespeare } from './shakespeare/collection'

/*
 * The collection this deployment serves. One collection per build for
 * now; choosing by host comes with the second collection (step 3).
 */
export const collection: Collection = shakespeare
