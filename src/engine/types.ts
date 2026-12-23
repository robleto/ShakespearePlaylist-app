import type { ComponentType } from 'react'

/*
 * The engine knows about a book of items — one page each — and the
 * stamps a holder collects against them. Everything a reader would
 * recognise as "Shakespeare" (or "ballparks", or "lighthouses") lives
 * in a Collection pack under src/collections/<id>/.
 */

/** A primitive value an item carries for its spec rows. */
export type AttrValue = string | number | boolean | null

/** One page of the book: a play, a ballpark, a lighthouse. */
export type Item = {
  id: string
  /** Registry code printed in the index and the machine-readable zone. */
  serial: string
  /** 1-based position in the book. */
  pageNumber: number
  title: string
  subtitle: string
  /** Key into Collection.categories. */
  category: string
  /** Path under /public, e.g. /plates/hamlet.svg. null = not yet commissioned. */
  plate: string | null
  /** Other names the intake agent should recognise. */
  altTitles?: string[]
  /** Short lines printed on the page (notable lines, mottos…). */
  quotes?: string[]
  /** Citations paired by index with quotes (e.g. "3.1"). */
  quoteRefs?: (string | null)[]
  /** Collection-specific facts, read by the collection's spec rows. */
  attrs: Record<string, AttrValue>
}

/** A collection-specific detail recorded on a stamp (company, opponent…). */
export type VisitField = {
  key: string
  label: string
  placeholder?: string
  /** What the intake model should put here, e.g. "<building/space>". */
  hint: string
  /** The intake review won't stamp without it. The manual form never requires. */
  requiredOnIntake?: boolean
}

/** A stamp's collection-specific details, keyed by VisitField.key. */
export type VisitFields = Record<string, string>

export type Category = {
  key: string
  /** Singular, as printed in a spec row: "Tragedy". */
  label: string
  /** Index heading: "TRAGEDIES". */
  heading: string
}

export type SpecRow = {
  label: string
  value: (item: Item) => React.ReactNode
  /** Wording for the roomier desktop data page, if it differs. */
  desktopValue?: (item: Item) => React.ReactNode
  /** Desktop data page only, and dropped first when room runs short. */
  extra?: boolean
  /** Spans both columns of the desktop data grid. */
  wide?: boolean
}

export type Collection = {
  /** Must match an id in src/collections/hosts.ts. */
  id: string
  /** localStorage key for the holder's stamps. */
  storageKey: string

  /** URL segment for an item page: "play" → /play/hamlet. */
  itemSegment: string

  /** Favicon set under /public. Sizes as in the <link> tags. */
  icons: {
    svg: string
    apple?: string
    /** Home-screen app icons (PNG): 192 and 512 square, plus a 512 maskable with the mark in the safe zone. */
    app?: { size192: string; size512: string; maskable512: string }
  }

  site: {
    /** Tab title and metadata: "Shakespeare Productions". */
    name: string
    /** Site mark in the top nav: first part roman, second italic. */
    mark: [string, string]
    description: string
  }

  cover: {
    /** Small line above the nation name: "Productions of". */
    nationSub: string
    /** The big name on the cover: "Shakespeare". */
    nation: string
    /** Document word: "Passport". */
    word: string
    /** Under the document word: "Experience Stamps". */
    sub: string
  }

  /** Text for the server-rendered cover route (hidden behind the book). */
  routeCover: {
    kicker: string
    tagline: string
    colophon: string[]
    rule: string[]
  }

  /** Nouns and registry phrases the engine prints. */
  vocab: {
    /** "play" — lower-case singular, used in sentences. */
    item: string
    /** "viewing" — lower-case singular. */
    visit: string
    /** "viewings" — lower-case plural. */
    visits: string
    /** Register page runner: "Visas · Viewings". */
    registerRunner: string
    /** Index sheet kicker: "SHAKESPEARE PRODUCTIONS". */
    indexKicker: string
    /** Index sheet footer: "FIRST FOLIO ED. · XXXIX PLAYS". */
    indexFooter: string
    /** Heading over an item's quotes: "NOTABLE LINES". */
    quotesLabel: string
  }

  /** What a stamp records beyond date and notes, and how it reads. */
  visit: {
    fields: VisitField[]
    notesPlaceholder: string
    /** Example for the "tell it in your own words" box on a new stamp. */
    tellPlaceholder: string
    /** Printed on the passport stamp: arc headline and locale line. */
    face: (f: VisitFields, item: Item) => { place: string; locale: string }
    /** A register ledger row: bold lead, then a meta line. */
    ledger: (f: VisitFields, item: Item) => { lead: string; meta: string }
    /** Ledger lead when nothing was recorded: "Company unrecorded". */
    leadFallback: string
  }

  /** Book order of index groups. */
  categories: Category[]
  /** Rows on the item's data page, in order. */
  spec: SpecRow[]

  /** Machine-readable zone at the foot of the desktop data page. */
  mrz: {
    /** Three-letter issuer code: "SPB". */
    issuer: string
    /** Codes for the second line, after the serial. */
    codes: (item: Item) => string[]
  }

  /** The emblem on the cover. Uses currentColor. */
  Seal: ComponentType<{ size?: number }>

  intake: {
    /** "Shakespeare Productions, a passport that records live Shakespeare productions" */
    product: string
    /** "a show" — what the user describes. */
    subject: string
    /** Alias examples, one per line, shown to the model. */
    aliasHints: string[]
    /** Clarify question when the user names something outside the collection. */
    outsideQuestion: string
    /** Example of an ambiguous mention: 'Henry IV" without a part number'. */
    ambiguousExample: string
    /** Example of a vague mention: '"the one with the witches"'. */
    vagueExample: string
  }

  items: Item[]

  /** Where to see what next. Omit and the Showings page and links go away. */
  showings?: {
    title: string
    byItem: { label: string; blurb: string }
    byPlace: { label: string; blurb: string }
    /** Published listings file under /public, e.g. productions.json. */
    file: string
  }
}
