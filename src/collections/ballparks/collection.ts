import type { Collection, Item, VisitFields } from '@/engine/types'
import items from './items.json'
import { Seal } from './Seal'

/*
 * Major League Ballparks — the thirty current big-league homes, as of
 * the 2026 season (the Athletics at Sutter Health Park until Las Vegas
 * opens; the Rays back at Tropicana Field). Figures are approximate and
 * drift with renovations; capacity prints rounded for that reason.
 */

type ParkAttrs = {
  team: string
  teamCode: string
  location: string
  opened: number
  roof: 'open' | 'retractable' | 'dome'
  surface: 'grass' | 'turf'
  capacity: number
}

const park = (item: Item) => item.attrs as ParkAttrs

const ROOF = { open: 'Open air', retractable: 'Retractable', dome: 'Fixed dome' }
const SURFACE = { grass: 'Natural grass', turf: 'Artificial turf' }

const CATEGORIES = [
  { key: 'al-east', label: 'AL East', heading: 'AMERICAN LEAGUE · EAST' },
  { key: 'al-central', label: 'AL Central', heading: 'AMERICAN LEAGUE · CENTRAL' },
  { key: 'al-west', label: 'AL West', heading: 'AMERICAN LEAGUE · WEST' },
  { key: 'nl-east', label: 'NL East', heading: 'NATIONAL LEAGUE · EAST' },
  { key: 'nl-central', label: 'NL Central', heading: 'NATIONAL LEAGUE · CENTRAL' },
  { key: 'nl-west', label: 'NL West', heading: 'NATIONAL LEAGUE · WEST' },
]

const division = (item: Item) =>
  CATEGORIES.find((c) => c.key === item.category)?.label ?? item.category

/** 37,755 → "≈ 38,000". Capacities move every few seasons. */
const roughly = (n: number) => `≈ ${(Math.round(n / 1000) * 1000).toLocaleString('en-US')}`

/** "vs. New York Yankees", or empty. */
const versus = (f: VisitFields) => (f.opponent ? `vs. ${f.opponent}` : '')

export const ballparks: Collection = {
  id: 'ballparks',
  storageKey: 'passport:ballparks',
  itemSegment: 'park',
  icons: { svg: '/brand/ballparks/icon.svg' },

  site: {
    name: 'Major League Ballparks',
    mark: ['Major League', 'Ballparks'],
    description:
      'A passport for the big-league parks. Thirty ballparks, stamped on the page when a game is seen.',
  },

  cover: {
    nationSub: 'Ballparks of',
    nation: 'Baseball',
    word: 'Passport',
    sub: 'Experience Stamps',
  },

  routeCover: {
    kicker: '· PASSPORT OF ATTENDANCE ·',
    tagline: 'An Inventory of Ballparks Visited',
    colophon: ['THIRTY CLUBS · THIRTY PARKS', 'TWO LEAGUES · SIX DIVISIONS', '· SEASON MMXXVI ·'],
    rule: [
      'A page is attested when a game has been seen in its park.',
      'The completed book is the artifact.',
    ],
  },

  vocab: {
    item: 'ballpark',
    visit: 'game',
    visits: 'games',
    registerRunner: 'Visas · Games',
    indexKicker: 'MAJOR LEAGUE BALLPARKS',
    indexFooter: 'SEASON MMXXVI ED. · XXX PARKS',
    quotesLabel: 'LANDMARKS',
  },

  visit: {
    fields: [
      {
        key: 'opponent',
        label: 'Opponent',
        placeholder: 'New York Yankees',
        hint: '<the visiting club, or the home club if the user sat with the visitors>',
        requiredOnIntake: true,
      },
      {
        key: 'score',
        label: 'Final score',
        placeholder: 'W 5–3',
        hint: '<final score as the user gave it, e.g. "W 5-3" or "4-2 Red Sox">',
      },
      { key: 'seats', label: 'Seats', placeholder: 'Sec 112 · Row F', hint: '<section/row/seat>' },
    ],
    tellPlaceholder: 'Wrigley with Dad in August 2019, Cubs beat the Cardinals 5–3.',
    notesPlaceholder: 'Who you went with, the play of the game, what you ate.',
    face: (f, item) => ({ place: versus(f) || park(item).team, locale: park(item).location }),
    ledger: (f) => ({
      lead: versus(f),
      meta: [f.score, f.seats].filter(Boolean).join(' · '),
    }),
    leadFallback: 'Opponent unrecorded',
  },

  categories: CATEGORIES,

  spec: [
    { label: 'Club', value: (i) => park(i).team },
    { label: 'Location', value: (i) => park(i).location },
    { label: 'Opened', value: (i) => park(i).opened },
    { label: 'Roof', value: (i) => ROOF[park(i).roof] },
    { label: 'Division', value: division, extra: true },
    { label: 'Surface', value: (i) => SURFACE[park(i).surface], extra: true },
    { label: 'Capacity', value: (i) => roughly(park(i).capacity), extra: true },
  ],

  mrz: {
    issuer: 'BPK',
    codes: (i) => [
      String(park(i).opened),
      park(i).teamCode,
      i.category.replace('-', '').toUpperCase(),
      park(i).roof.slice(0, 1).toUpperCase(),
      `C${Math.round(park(i).capacity / 1000)}`,
    ],
  },

  Seal,

  intake: {
    product:
      'Major League Ballparks, a passport that records\nmajor-league ballparks visited for a game',
    subject: 'a game',
    aliasHints: [
      '"Fenway" → fenway-park',
      '"the Bronx" → yankee-stadium',
      '"Minute Maid" → daikin-park',
      '"Yankees at Red Sox" → fenway-park (the home club\'s park)',
    ],
    outsideQuestion: 'which major-league ballpark was it?',
    ambiguousExample: '"a game in Chicago" without naming the club',
    vagueExample: '"the park with the pool"',
  },

  items: items as Item[],
}
