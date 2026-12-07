import Link from 'next/link'
import { Fragment } from 'react'
import { notFound } from 'next/navigation'
import { getCollection } from '@/collections'
import { itemsOf } from '@/engine/items'
import { HOLDER } from '@/lib/holder'
import { itemHref } from '@/lib/navigation'
import { ProgressBadge } from '@/components/passport/ProgressBadge'

/** Lines joined with <br />, as the cover's stacked blocks print them. */
function Lines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </>
  )
}

export default function CoverPage({ params }: { params: { collection: string } }) {
  const c = getCollection(params.collection)
  if (!c) notFound()
  const items = itemsOf(c)
  const { site, routeCover, Seal } = c
  return (
    <div
      className="page"
      style={{
        padding: '18px 16px 30px',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
      }}
    >
      {/* top frame */}
      <div className="chrome-line" style={{ borderTopWidth: 2 }} />

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          padding: '10px 0',
          minWidth: 0,
        }}
      >
        <div
          className="mono-cap"
          style={{
            color: 'var(--ink-soft)',
            marginBottom: 12,
            fontSize: 8,
            letterSpacing: '.28em',
          }}
        >
          {routeCover.kicker}
        </div>

        <h1 className="play-title" style={{ fontSize: 46, lineHeight: 0.9, margin: 0 }}>
          {site.mark[0]}
          <br />
          <span style={{ fontStyle: 'italic', fontWeight: 400 }}>{site.mark[1]}</span>
        </h1>
        <div className="play-sub" style={{ fontSize: 13, marginTop: 6, padding: '0 12px' }}>
          {routeCover.tagline}
        </div>

        <div style={{ margin: '20px 0 18px' }}>
          <Seal size={120} />
        </div>

        <div
          className="mono-tiny"
          style={{
            color: 'var(--ink-soft)',
            fontSize: 7,
            letterSpacing: '.2em',
            padding: '0 6px',
            lineHeight: 1.5,
          }}
        >
          <Lines lines={routeCover.colophon} />
        </div>

        <div
          className="play-sub"
          style={{
            fontSize: 11,
            marginTop: 18,
            padding: '0 18px',
            lineHeight: 1.4,
            color: 'var(--ink-soft)',
          }}
        >
          <Lines lines={routeCover.rule} />
        </div>
      </div>

      {/* holder block */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 10,
          padding: '10px 0',
          borderTop: '1px solid var(--ink)',
          borderBottom: '1px solid var(--ink)',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div className="mono-tiny" style={{ fontSize: 7 }}>
            HOLDER
          </div>
          <div
            className="play-title"
            style={{
              fontSize: 18,
              margin: '2px 0 0',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {HOLDER.name}
          </div>
        </div>
        <div style={{ textAlign: 'right', minWidth: 0 }}>
          <div className="mono-tiny" style={{ fontSize: 7 }}>
            ISSUED
          </div>
          <div className="f-mono" style={{ fontSize: 11, marginTop: 2 }}>
            {HOLDER.issued}
          </div>
        </div>
      </div>

      {/* footer line */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '8px 0 0',
          alignItems: 'baseline',
          gap: 6,
        }}
      >
        <ProgressBadge total={items.length} />
        <Link
          href={itemHref(c, items[0].id)}
          className="mono-cap"
          style={{
            color: 'var(--vermilion)',
            fontSize: 9,
            letterSpacing: '.22em',
            textDecoration: 'none',
          }}
        >
          OPEN BOOK →
        </Link>
      </div>
    </div>
  )
}
