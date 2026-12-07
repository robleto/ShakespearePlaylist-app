import fs from 'node:fs'
import path from 'node:path'
import type { Production, ProductionsFile } from '@/types/production'

// Server-only. Reads a collection's published listings file under
// public/ (the static file the discovery:publish pipeline emits).
//
// Each file is read once and cached for the process. In dev, restarting
// `pnpm dev` reloads it. In prod, a redeploy picks up the new file.

const cache = new Map<string, ProductionsFile>()

function load(file: string): ProductionsFile {
  const hit = cache.get(file)
  if (hit) return hit
  let parsed: ProductionsFile
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', file), 'utf-8'))
  } catch {
    parsed = { productions: [], lastPublished: null }
  }
  cache.set(file, parsed)
  return parsed
}

/** Every listed production in `file`, sorted by start date. */
export function allProductions(file: string): Production[] {
  return [...load(file).productions].sort((a, b) => a.startDate.localeCompare(b.startDate))
}
