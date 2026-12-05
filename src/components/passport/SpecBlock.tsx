import type { Play, PlayGenre } from '@/types/play'
import { formatRuntime } from '@/lib/plays'

const GENRE_LABEL: Record<PlayGenre, string> = {
  tragedy: 'Tragedy',
  comedy: 'Comedy',
  history: 'History',
  romance: 'Romance',
  apocrypha: 'Apocrypha',
}

/* The phone leaf is always short on room, so it carries only the
 * fields a theatre-goer reaches for. Acts, folio and source live on the
 * desktop data page, which drops them too when the lines need room. */
export function SpecBlock({ play }: { play: Play }) {
  return (
    <div className="spec">
      <Row k="Class.">{GENRE_LABEL[play.genre]}</Row>
      <Row k="Year writ.">{play.yearWritten}</Row>
      <Row k="Cast">{play.characterCount} speaking parts</Row>
      <Row k="Runtime">≈ {formatRuntime(play.approximateRuntime)} (uncut)</Row>
    </div>
  )
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="row">
      <span className="k">{k}</span>
      <span className="v">{children}</span>
    </div>
  )
}
