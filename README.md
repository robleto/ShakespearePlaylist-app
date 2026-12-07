# Shakespeare Playbook

A digital passport for tracking live Shakespeare productions. Thirty-nine plays, one page each. See the show, stamp the page. The completed book is the artifact.

## Status

**v1, in progress.** Single-user, single-device, localStorage-backed (storage schema v2; v1 saves upgrade on load). No accounts, no sync, no analytics.

## Form factor

**Mobile-only by design.** A passport is held in the hand, not displayed on a 27" monitor. The 360×740 frame is canonical; mobile is the product. Desktop renders the same canvas with a short banner above it ("For handheld carriage · rendered at issue size") — graceful degrade, not parity. The desktop view is for previewing during development and casual reads; it isn't an alternate UX target.

## Intentions, down the road

- **v2** — accounts, multi-device sync. The dormant `prisma/schema.prisma` becomes the live data model. The localStorage-only assumption ends.
- **Step 4c** — resurrect the scraper pipeline from git history (`ShakesFind` adapters, normalization, review queue) and feed it into `data/productions.source.json` via the existing `discovery:publish` boundary.
- **Apple App Store** — long-term distribution target. This Next.js codebase is the proving ground for visual system, voice, and interaction model. An App Store version (likely React Native or native Swift) will inherit the design and ship as a phone-first app.

## Stack

- Next.js 14 (App Router) · React 18 · TypeScript
- Tailwind CSS for layout utilities; design tokens + component classes in `src/app/globals.css`
- `next/font/google` for EB Garamond, IBM Plex Sans, IBM Plex Mono
- Prisma schema is in the repo (`prisma/schema.prisma`) and shapes the v2 data model — currently dormant; v1 stores stamps in `localStorage`
- Anthropic SDK for the AI chat input (Step 3)

## Local development

```bash
pnpm install
pnpm dev          # http://localhost:3000 (Shakespeare, the default)
                  # http://ballparks.localhost:3000 (Major League Ballparks)
pnpm build        # production build
pnpm test         # vitest
```

`.env.example` lists the env vars used. The Anthropic key (`ANTHROPIC_API_KEY`) is read server-side only. `DEFAULT_COLLECTION` picks the collection served on hosts that match none (default `shakespeare`).

## Repo layout

The app is an engine plus collection packs. The engine knows about a book of
items (one page each) and the stamps a holder collects against them; every
collection-specific word, field, emblem and colour lives in a pack.

One deployment serves every collection. `src/middleware.ts` picks the
collection from the request's host (`src/collections/hosts.ts`) and rewrites
`/x` to `/<collection>/x`, so routes live under `src/app/[collection]/` while
the browser keeps the public URL. A host whose first label names a collection
(`ballparks.localhost`, `ballparks.example.com`) gets that collection; a listed
domain in `hosts.ts` wins; anything else gets the default.

```
src/
  middleware.ts       Host → collection rewrite
  app/
    [collection]/     Root layout (fonts, theme, metadata), cover,
                      /<itemSegment>/[id], /showings
    api/chat/         Intake endpoint (the client sends its collection id)
  engine/
    types.ts          Item, Collection — the contract a pack fills in
    items.ts          Book-order lookups over a collection
  collections/
    hosts.ts          Collection ids and the host map (edge-safe, no data)
    index.ts          Registry: id → Collection
    context.tsx       useCollection() for client components
    collection.test.ts  Shape checks every pack must pass
    shakespeare/      The 39 plays (seed.json: stand-in stamps until accounts)
    ballparks/        The 30 MLB parks, plus theme.css
      collection.ts   Vocabulary, cover, categories, spec rows, MRZ, visit fields, intake hints
      items.json      The items
      Seal.tsx        Cover emblem
  components/         Book, passport, and showings UI (domain-free)
  hooks/              usePlaybook (stamps store, one per collection), page turns
  lib/                Stamps, storage, navigation, intake prompt/schema
prisma/
  schema.prisma       v2 schema, dormant in v1 (rewritten when accounts ship)
public/
  brand/<id>/         Favicons per collection
  plates/             SVG/PNG illustration plates per item
  productions.json    Shakespeare showings (see scripts/discovery)
scripts/              Discovery pipeline
```

### Adding a collection

1. Create `src/collections/<id>/` with `items.json` (see `Item` in
   `src/engine/types.ts`), a `collection.ts` exporting a `Collection`, and a
   `Seal.tsx`. Copy `ballparks/` as a starting point.
2. Add the id to `COLLECTION_IDS` in `src/collections/hosts.ts` and the pack to
   `COLLECTIONS` in `src/collections/index.ts`. Add its production domain to
   `HOSTS` once one points at the site.
3. Optional: a `theme.css` scoped to `html[data-collection='<id>']` (cloth
   colour, `--font-title`), imported in `src/app/[collection]/layout.tsx`; a
   favicon under `public/brand/<id>/`; `showings` if there are listings.
4. `pnpm test`, then open `http://<id>.localhost:3000`.

A stamp is `{ itemId, date, fields, notes }`. `fields` holds whatever the
collection declares in `visit.fields` (company, venue, director for
Shakespeare; opponent, score, seats for a ballpark), and `visit.face` /
`visit.ledger` decide how a stamp reads on the page. The manual form, the AI
intake prompt and its review form are all built from that list. Each
collection keeps its stamps under its own `storageKey`.

## Build sequence

The product is being built in four steps. Each must work end-to-end before the next.

1. **Static passport** — three routes, real data, no interactivity. ✅
2. **Manual stamping** — `usePlaybook` hook + stamp form on each play page.
3. **AI chat input** — paste a description of a show, extract structured stamp data via Anthropic, confirm, stamp.
4. **Discovery layer** — surface "currently playing" productions on unstamped pages. Editorial review pipeline writes `public/productions.json`; the frontend reads it as static.

## Design

Visual system from the design handoff (Shake.zip). Tokens, typography, and stamp behavior are defined in `src/app/globals.css` — ported from the handoff's `styles.css`. Plate artwork lives in `public/plates/`. The handoff bundle itself is gitignored (`.design-handoff/`); keep your local copy in sync with `Downloads/Shake.zip`.

Voice is institutional and registry-dry. "AWAITING INSPECTION", "ATTESTED · 02 VIEWINGS", "NO PRODUCTIONS ON RECORD" — never "you haven't seen this yet" or anything with an emoji.
