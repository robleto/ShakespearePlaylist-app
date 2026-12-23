'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Stamp, StampDraft } from '@/types/stamp'
import type { VisitFields } from '@/engine/types'
import { cleanFields } from '@/lib/playbook-storage'
import { usePlaybook } from '@/hooks/usePlaybook'
import { useCollection } from '@/collections/context'
import type { ChatRouteResponse } from '@/lib/chat-schema'
import { VisitDate, humanDate } from './VisitDate'
import { useRouter } from 'next/navigation'
import { itemHref } from '@/lib/navigation'
import { tapFeedback } from '@/lib/native'

/** itemId is left out when recording from anywhere: the words name the item. */
export type StampSheetMode =
  { kind: 'new'; itemId?: string } | { kind: 'edit'; stamp: Stamp } | null
type Mode = StampSheetMode

/*
 * Recording a visit means telling it: one box, read by the intake model,
 * which fills the stamp's details. The details sit underneath as a small
 * read-only proof; editing them by hand is a deliberate switch, not a
 * second way in. Amending an existing stamp, or a server with no model,
 * goes straight to the hand-edit fields.
 */
export function StampSheet({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  const collection = useCollection()
  const { addStamp, updateStamp, deleteStamp } = usePlaybook()
  const editing = mode?.kind === 'edit' ? mode.stamp : null
  const router = useRouter()
  const fixedItemId = mode?.kind === 'new' ? mode.itemId : editing?.itemId
  const [foundItemId, setFoundItemId] = useState<string | null>(null)
  const itemId = fixedItemId ?? foundItemId ?? ''
  const item = collection.items.find((i) => i.id === itemId)
  const { fields: visitFields, notesPlaceholder } = collection.visit

  const [date, setDate] = useState(editing?.date ?? '')
  const [fields, setFields] = useState<VisitFields>(
    withShownFields(editing?.fields ?? {}, visitFields)
  )
  const [notes, setNotes] = useState(editing?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [told, setTold] = useState('')
  const [readText, setReadText] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [aiNote, setAiNote] = useState<string | null>(null)
  const [options, setOptions] = useState<string[]>([])
  const [aiOff, setAiOff] = useState(false)
  const [handEdit, setHandEdit] = useState(false)
  const toldRef = useRef<HTMLTextAreaElement>(null)

  // Reset whenever the sheet opens with a different mode
  useEffect(() => {
    if (!mode) return
    if (mode.kind === 'edit') {
      const s = mode.stamp
      setDate(s.date)
      setFields(withShownFields(s.fields, visitFields))
      setNotes(s.notes ?? '')
    } else {
      setDate('')
      setFields({})
      setNotes('')
    }
    setError(null)
    setTold('')
    setReadText(null)
    setBusy(false)
    setAiNote(null)
    setOptions([])
    setFoundItemId(null)
    setHandEdit(mode.kind === 'edit')
    // visitFields is static per collection
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  useEffect(() => {
    if (mode?.kind === 'new') toldRef.current?.focus()
  }, [mode])

  // Lock body scroll + close on Escape
  useEffect(() => {
    if (!mode) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [mode, onClose])

  if (!mode) return null
  if (typeof document === 'undefined') return null

  const anyItem = !fixedItemId
  // Without a model, recording from anywhere has no way to name the item.
  const telling = !editing && (!aiOff || anyItem)
  const showFields = handEdit || !telling
  // The words in the box haven't been read yet (or changed since).
  const unread = telling && told.trim() !== '' && told.trim() !== readText

  function save() {
    setError(null)
    if (!item) {
      setError(`Say which ${collection.vocab.item} it was.`)
      return
    }
    const dateTrim = date.trim()
    if (dateTrim && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(dateTrim)) {
      setError('Enter the year as four digits, like 2024, or leave it blank.')
      return
    }
    const draft: StampDraft = {
      itemId,
      date: dateTrim,
      fields: cleanFields(fields),
      notes: notes.trim() || undefined,
      source: readText ? 'ai-chat' : 'manual',
    }
    if (editing) updateStamp(editing.id, draft)
    else addStamp(draft)
    // In the app, the stamp lands with a thump.
    void tapFeedback(editing ? 'light' : 'success')
    onClose()
    if (anyItem) router.push(itemHref(collection, item.id))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (unread) read()
    else save()
  }

  async function read(text = told.trim()) {
    if (!text || busy) return
    setBusy(true)
    setAiNote(null)
    setOptions([])
    const failed = 'That didn’t come through. Try again in a moment.'
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          collection: collection.id,
          text,
          todayISO: today(),
          itemId: fixedItemId,
        }),
      })
      if (res.status === 503) {
        setAiOff(true)
        if (anyItem) setAiNote('Recording by description isn’t available right now.')
        return
      }
      const out = (await res.json()) as ChatRouteResponse
      if (out.kind === 'extracted') {
        // The box is the source: a new reading replaces the last one.
        const d = out.data
        setDate(d.date ?? '')
        setFields(
          Object.fromEntries(
            Object.entries(d.fields ?? {}).filter(([, v]) => Boolean(v))
          ) as VisitFields
        )
        setNotes(d.notes ?? '')
        if (anyItem) setFoundItemId(d.itemId)
        setReadText(told.trim())
      } else if (out.kind === 'clarify') {
        setAiNote(out.data.question)
        setOptions(out.data.options ?? [])
      } else {
        setAiNote(failed)
      }
    } catch {
      setAiNote(failed)
    } finally {
      setBusy(false)
    }
  }

  function handleDelete() {
    if (!editing) return
    if (!window.confirm('Delete this stamp? This cannot be undone.')) return
    deleteStamp(editing.id)
    onClose()
  }

  const primary = busy ? 'READING…' : unread ? 'READ IT' : editing ? 'SAVE' : 'STAMP'

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'Edit stamp' : `Record ${collection.vocab.visit}`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.45)',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      />
      <form
        onSubmit={handleSubmit}
        className="page stamp-modal"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 500,
          maxHeight: 'calc(100dvh - 32px)',
          overflowY: 'auto',
          padding: '22px 22px 20px',
          border: '1px solid var(--ink)',
          boxShadow: '0 18px 50px rgba(0,0,0,0.35)',
        }}
      >
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <div className="play-title" style={{ fontSize: 24, lineHeight: 1.05 }}>
              {editing ? 'Amend Entry' : `New ${capitalize(collection.vocab.visit)}`}
            </div>
            {item && (
              <div className="play-sub" style={{ fontSize: 13, marginTop: 3 }}>
                {item.title}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mono-cap"
            aria-label="Close"
            style={{
              background: 'transparent',
              border: '1px solid var(--ink-faint)',
              padding: '4px 10px',
              color: 'var(--ink)',
              cursor: 'pointer',
              fontSize: 9,
              flexShrink: 0,
            }}
          >
            CLOSE
          </button>
        </header>

        {telling && (
          <div style={{ marginBottom: 18 }}>
            <label
              htmlFor="stamp-told"
              className="play-sub"
              style={{ fontSize: 15, display: 'block', marginBottom: 8, color: 'var(--ink)' }}
            >
              {anyItem
                ? `Tell it in your own words: which ${collection.vocab.item}, when, where, and whatever you remember.`
                : 'Tell it in your own words: when, where, and whatever you remember.'}
            </label>
            <textarea
              id="stamp-told"
              ref={toldRef}
              value={told}
              onChange={(e) => setTold(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault()
                  if (unread) read()
                  else save()
                }
              }}
              rows={4}
              placeholder={collection.visit.tellPlaceholder}
              style={{
                ...inputStyle,
                fontSize: 16,
                lineHeight: 1.45,
                padding: '12px 14px',
                resize: 'vertical',
                minHeight: 110,
                background: 'var(--paper)',
                border: '1px solid var(--ink)',
              }}
            />
            {aiNote && (
              <div
                className="play-sub"
                role="status"
                style={{ fontSize: 13, color: 'var(--vermilion)', marginTop: 6 }}
              >
                {aiNote}
              </div>
            )}
            {options.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {options.map((o) => (
                  <button
                    key={o}
                    type="button"
                    className="play-sub"
                    onClick={() =>
                      read(`${told.trim()}\n\n(For the ${collection.vocab.item}, I mean: ${o}.)`)
                    }
                    style={{
                      fontSize: 13,
                      padding: '5px 10px',
                      border: '1px solid var(--ink)',
                      background: 'transparent',
                      color: 'var(--ink)',
                      cursor: 'pointer',
                    }}
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {showFields ? (
          <div>
            {telling && (
              <SectionHead label="Details" action="Done" onAction={() => setHandEdit(false)} />
            )}
            <VisitDate value={date} onChange={setDate} inputStyle={inputStyle} />
            {visitFields.map((f) => (
              <Field key={f.key} label={f.label}>
                <input
                  type="text"
                  value={fields[f.key] ?? ''}
                  onChange={(e) => setFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  style={inputStyle}
                />
              </Field>
            ))}
            <Field label="Notes">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder={notesPlaceholder}
                style={{ ...inputStyle, resize: 'vertical', minHeight: 70 }}
              />
            </Field>
            {editing && olderDetails(editing.fields) && (
              <div
                className="play-sub"
                style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: -4 }}
              >
                Also on this stamp: {olderDetails(editing.fields)}
              </div>
            )}
          </div>
        ) : (
          <div
            style={{
              borderTop: '1px dashed var(--ink-faint)',
              paddingTop: 10,
              opacity: busy ? 0.5 : 1,
              transition: 'opacity 150ms ease',
            }}
            aria-live="polite"
          >
            <SectionHead
              label={readText ? 'On the stamp' : 'The stamp will read'}
              action="Edit"
              onAction={() => setHandEdit(true)}
            />
            <dl className="stamp-proof">
              {anyItem && (
                <ProofRow label={capitalize(collection.vocab.item)} value={item?.title ?? ''} />
              )}
              <ProofRow label="When" value={humanDate(date)} />
              {visitFields.map((f) => (
                <ProofRow key={f.key} label={f.label} value={fields[f.key] ?? ''} />
              ))}
              <ProofRow label="Notes" value={notes} />
            </dl>
          </div>
        )}

        {error && (
          <div
            className="mono-cap"
            style={{
              color: 'var(--vermilion)',
              fontSize: 9,
              padding: '6px 8px',
              border: '1px solid var(--vermilion)',
              marginTop: 10,
            }}
          >
            ! {error}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: editing ? '1fr 1fr 1fr' : '1fr 2fr',
            gap: 8,
            marginTop: 18,
          }}
        >
          {editing && (
            <button
              type="button"
              onClick={handleDelete}
              className="mono-cap"
              style={{
                fontSize: 10,
                padding: '11px 8px',
                border: '1px dashed var(--vermilion)',
                color: 'var(--vermilion)',
                background: 'transparent',
                cursor: 'pointer',
              }}
            >
              DELETE
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="mono-cap"
            style={{
              fontSize: 10,
              padding: '11px 8px',
              border: '1px solid var(--ink-faint)',
              color: 'var(--ink)',
              background: 'transparent',
              cursor: 'pointer',
            }}
          >
            CANCEL
          </button>
          <button
            type="submit"
            disabled={busy}
            className="mono-cap"
            style={{
              fontSize: 10,
              padding: '11px 8px',
              border: '1px solid var(--ink)',
              color: 'var(--paper)',
              background: 'var(--ink)',
              cursor: busy ? 'progress' : 'pointer',
              fontWeight: 600,
            }}
          >
            {primary}
          </button>
        </div>
      </form>
    </div>,
    document.body
  )
}

function SectionHead({
  label,
  action,
  onAction,
}: {
  label: string
  action: string
  onAction: () => void
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 6,
      }}
    >
      <span
        className="mono-cap"
        style={{ fontSize: 8, letterSpacing: '0.18em', color: 'var(--ink-soft)' }}
      >
        {label}
      </span>
      <button
        type="button"
        onClick={onAction}
        className="play-sub"
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          fontSize: 13,
          color: 'var(--ink)',
          textDecoration: 'underline',
          textUnderlineOffset: 3,
          cursor: 'pointer',
        }}
      >
        {action}
      </button>
    </div>
  )
}

function ProofRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd className={value ? undefined : 'is-empty'}>{value || '—'}</dd>
    </>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'block', marginBottom: 12 }}>
      <span
        className="mono-cap"
        style={{
          fontSize: 8,
          letterSpacing: '0.18em',
          color: 'var(--ink-soft)',
          display: 'block',
          marginBottom: 4,
        }}
      >
        {label}
      </span>
      {children}
    </label>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  fontFamily: 'var(--font-body), system-ui, sans-serif',
  fontSize: 14,
  padding: '8px 10px',
  border: '1px solid var(--ink-faint)',
  background: 'var(--paper-deep)',
  color: 'var(--ink)',
  boxSizing: 'border-box',
  borderRadius: 0,
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Older stamps recorded venue and city apart; show them in the one field. */
function withShownFields(f: VisitFields, shown: { key: string }[]): VisitFields {
  if (!shown.some((s) => s.key === 'location') || f.location) return f
  const location = [f.venue, f.city].filter(Boolean).join(', ')
  return location ? { ...f, location } : f
}

/** Details from the older, longer form that this form no longer shows. */
function olderDetails(f: VisitFields): string {
  if (!('productionCompany' in f || 'director' in f || 'leadActor' in f)) return ''
  return [f.productionCompany, f.director && `dir. ${f.director}`, f.leadActor]
    .filter(Boolean)
    .join(', ')
}
