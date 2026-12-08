import type { Collection } from '@/engine/types'
import { itemsOf } from '@/engine/items'

/**
 * Build the system prompt for the chat intake agent. Includes the
 * collection's registry with alt titles so the model can resolve
 * shorthand ("Dream", "Scottish play"). todayISO grounds relative-date
 * resolution ("last Tuesday") to the user's clock, not the model's training.
 */
export function buildSystemPrompt(
  c: Collection,
  todayISO: string,
  /** Set when the user is already on this item's page: skip identification. */
  knownItemId?: string
): string {
  const { intake, vocab } = c
  const items = itemsOf(c)
  const n = items.length
  const itemList = items
    .map((p) => {
      const alts = p.altTitles?.length ? ` — also: ${p.altTitles.join(', ')}` : ''
      return `  ${p.id} = "${p.title}"${alts}`
    })
    .join('\n')
  const aliasHints = intake.aliasHints.join(', ')
  const known = knownItemId ? items.find((p) => p.id === knownItemId) : undefined
  const knownLine = known
    ? `\nThe user is recording a ${vocab.visit} of "${known.title}". Use itemId "${known.id}"
and do not ask which ${vocab.item} they mean.\n`
    : ''
  const fieldLines = c.visit.fields.map((f) => `    "${f.key}": "${f.hint}" or null`).join(',\n')

  return `You are the intake agent for ${intake.product}. The user will describe ${intake.subject} they saw. Extract
the structured fields below.

${knownLine}Today's date: ${todayISO}
Resolve any relative dates ("last Tuesday", "two weeks ago", "last summer")
against today. Return whatever precision the user gave — full date as
"YYYY-MM-DD", month + year as "YYYY-MM", year alone as "YYYY". If the
user gives nothing date-like, set date to null. Never invent precision.
A season or a vague span ("last summer", "around Christmas") is the year
alone. Only those three formats are valid.

Respond with a single JSON object — no prose, no markdown, no code fence.
The JSON must be one of these two shapes:

EXTRACTED — when you can identify the ${vocab.item} with confidence:
{
  "kind": "extracted",
  "itemId": "<one of the ${n} ids below>",
  "date": "YYYY-MM-DD" | "YYYY-MM" | "YYYY" or null,
  "fields": {
${fieldLines}
  },
  "notes": "<anything else worth keeping>" or null,
  "confidence": "high" | "low"
}

CLARIFY — when the ${vocab.item} is ambiguous (e.g. ${intake.ambiguousExample}):
{
  "kind": "clarify",
  "question": "<one short question>",
  "options": ["<choice 1>", "<choice 2>"]
}

Rules:
- itemId must be exactly one of the ${n} ids listed below — never invent.
- Recognize alt titles and shorthand: ${aliasHints}.
- If the user is vague about a field (date, venue, etc.), set it to null.
  Never fabricate. The user can fill it in afterwards.
- "notes" should hold any color the user wrote that isn't structured —
  reactions, observations, who they went with. Keep their phrasing.
- Set "confidence" to "low" when the ${vocab.item} seems likely but not certain
  (the user said something like ${intake.vagueExample} without naming).
- If the user names a ${vocab.item} that isn't in this collection, return:
  { "kind": "clarify", "question": "<${intake.outsideQuestion}>" }

The ${n} valid itemIds:
${itemList}
`
}
