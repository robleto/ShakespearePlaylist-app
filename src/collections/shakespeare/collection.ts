import type { Collection, Item, VisitFields } from '@/engine/types'
import items from './items.json'
import seed from './seed.json'
import { Seal } from './Seal'

/*
 * Shakespeare Productions — the 39 plays.
 *
 * Item provenance (items.json):
 * - id, title, category (genre), quotes (notable lines): ours
 * - subtitle, serial, pageNumber, attrs.yearWritten, attrs.characterCount,
 *   attrs.approximateRuntime, attrs.folioLabel, plate, attrs.source:
 *   aligned to the design fixture (data.js) so visual screenshots and
 *   live UI agree
 * - attrs.approximateRuntime is "uncut full text" minutes
 * - plate values are paths under /public; null = placeholder
 */

type PlayAttrs = {
  yearWritten: number
  acts: number
  characterCount: number
  inFirstFolio: boolean
  folioLabel: string
  source: string
  approximateRuntime: number
}

const play = (item: Item) => item.attrs as PlayAttrs

/** Minutes as "Xh YYm". */
export function formatRuntime(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h}h ${String(m).padStart(2, '0')}m`
}

const CATEGORIES = [
  { key: 'tragedy', label: 'Tragedy', heading: 'TRAGEDIES' },
  { key: 'comedy', label: 'Comedy', heading: 'COMEDIES' },
  { key: 'history', label: 'History', heading: 'HISTORIES' },
  { key: 'romance', label: 'Romance', heading: 'ROMANCES' },
  { key: 'apocrypha', label: 'Apocrypha', heading: 'APOCRYPHA' },
]

const categoryLabel = (item: Item) =>
  CATEGORIES.find((c) => c.key === item.category)?.label ?? item.category

const pad = (n: number) => String(n).padStart(2, '0')

/** "Barbican · London" */
const venueLine = (f: VisitFields) => [f.venue, f.city].filter(Boolean).join(' · ')

/** "Dir. Robert Icke" or "Lead — Adjoa Andoh"; empty if neither. */
export function roleLine(f: VisitFields): string {
  if (f.director) return `Dir. ${f.director}`
  if (f.leadActor) return `Lead — ${f.leadActor}`
  return ''
}

export const shakespeare: Collection = {
  id: 'shakespeare',
  // Predates collections; kept so existing holders keep their stamps.
  storageKey: 'playbook:v1',
  itemSegment: 'play',
  icons: { svg: '/brand/shakespeare/icon.svg', apple: '/brand/shakespeare/apple-icon.png' },

  site: {
    name: 'Shakespeare Productions',
    mark: ['Shakespeare', 'Productions'],
    description:
      'A passport for live Shakespeare. Thirty-nine plays, stamped on the page when the show is seen.',
  },

  cover: {
    nationSub: 'Productions of',
    nation: 'Shakespeare',
    word: 'Passport',
    sub: 'Experience Stamps',
  },

  routeCover: {
    kicker: '· PASSPORT OF VIEWING ·',
    tagline: 'An Inventory of Productions Attended Live',
    colophon: [
      'AFTER MR. WILLIAM SHAKESPEARES',
      'COMEDIES, HISTORIES & TRAGEDIES',
      '· LONDON · ANNO MDCXXIII ·',
    ],
    rule: [
      'A page is attested when its play has been seen in performance.',
      'The completed book is the artifact.',
    ],
  },

  vocab: {
    item: 'play',
    visit: 'viewing',
    visits: 'viewings',
    registerRunner: 'Visas · Viewings',
    indexKicker: 'SHAKESPEARE PRODUCTIONS',
    indexFooter: 'FIRST FOLIO ED. · XXXIX PLAYS',
    quotesLabel: 'NOTABLE LINES',
  },

  visit: {
    fields: [
      {
        key: 'productionCompany',
        label: 'Production company',
        placeholder: 'Royal Shakespeare Co.',
        hint: '<name>',
        requiredOnIntake: true,
      },
      {
        key: 'venue',
        label: 'Venue',
        placeholder: 'Barbican',
        hint: '<building/space>',
        requiredOnIntake: true,
      },
      {
        key: 'city',
        label: 'City',
        placeholder: 'London',
        hint: '<city name>',
        requiredOnIntake: true,
      },
      { key: 'director', label: 'Director', placeholder: 'Robert Icke', hint: '<name>' },
      { key: 'leadActor', label: 'Lead actor', placeholder: 'Adjoa Andoh', hint: '<name>' },
    ],
    notesPlaceholder: 'Standing, gallery, or any detail worth keeping.',
    face: (f) => ({
      place: f.venue || f.productionCompany || 'Venue unrecorded',
      locale: f.city ?? '',
    }),
    ledger: (f) => ({
      lead: f.productionCompany ?? '',
      meta: [venueLine(f), roleLine(f)].filter(Boolean).join(' · '),
    }),
    leadFallback: 'Company unrecorded',
  },

  categories: CATEGORIES,

  // The phone leaf is always short on room, so it carries only the
  // fields a theatre-goer reaches for. Acts, folio and source live on
  // the desktop data page, which drops them too when the lines need room.
  spec: [
    { label: 'Class.', value: categoryLabel },
    { label: 'Year writ.', value: (i) => play(i).yearWritten },
    { label: 'Cast', value: (i) => `${play(i).characterCount} speaking parts` },
    {
      label: 'Runtime',
      value: (i) => `≈ ${formatRuntime(play(i).approximateRuntime)} (uncut)`,
      desktopValue: (i) => `≈ ${formatRuntime(play(i).approximateRuntime)} uncut`,
    },
    { label: 'Acts', value: (i) => play(i).acts, extra: true },
    { label: 'Folio', value: (i) => play(i).folioLabel, extra: true },
    { label: 'Source', value: (i) => play(i).source, extra: true, wide: true },
  ],

  mrz: {
    issuer: 'SPB',
    codes: (i) => [
      String(play(i).yearWritten),
      i.category.slice(0, 3).toUpperCase(),
      `A${play(i).acts}`,
      `C${pad(play(i).characterCount)}`,
      `R${play(i).approximateRuntime}`,
    ],
  },

  Seal,

  intake: {
    product: 'Shakespeare Productions, a passport that records\nlive Shakespeare productions',
    subject: 'a show',
    aliasHints: [
      '"Dream" → midsummer-nights-dream',
      '"Scottish play" → macbeth',
      '"R&J" → romeo-and-juliet',
    ],
    outsideQuestion: 'which Shakespeare play did you mean?',
    ambiguousExample: '"Henry IV" without a part number',
    vagueExample: '"the one with the witches"',
  },

  items: items as Item[],
  seed,

  showings: {
    title: 'Showings',
    byItem: { label: 'What to see where', blurb: 'Pick a play, find a stage.' },
    byPlace: { label: 'Where to see what', blurb: 'Pick a city, see what is on.' },
    file: 'productions.json',
  },
}
