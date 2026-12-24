import { useId } from 'react'
import type { Item } from '@/engine/types'

/** First letter of the title, skipping a leading article. */
function initialOf(title: string): string {
  const word = title.replace(/^(the|a|an)\s+/i, '').trim()
  return (word[0] ?? '?').toUpperCase()
}

/*
 * Items without commissioned art get an engraved cartouche: the title's
 * initial in a ruled oval with hatched shading, drawn in ink so it sits
 * with the engraved plates rather than reading as a missing image.
 */
function Cartouche({ item }: { item: Item }) {
  // unique per render: the page is also drawn in a hidden route copy,
  // and a clip id resolved there would not apply here
  const clipId = `cartouche-${useId().replace(/:/g, '')}`
  const hatch = Array.from({ length: 17 }, (_, i) => 22 + i * 9.5)
  return (
    <svg
      className="plate-cartouche"
      viewBox="0 0 200 200"
      role="img"
      aria-label={item.title}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="100" cy="100" rx="70" ry="84" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`} className="cartouche-hatch">
        {hatch.map((y) => (
          <line key={y} x1="20" x2="180" y1={y} y2={y} />
        ))}
      </g>
      <ellipse className="cartouche-field" cx="100" cy="100" rx="56" ry="70" />
      <ellipse className="cartouche-rule" cx="100" cy="100" rx="78" ry="92" />
      <ellipse className="cartouche-rule thin" cx="100" cy="100" rx="72" ry="86" />
      <ellipse className="cartouche-rule thin" cx="100" cy="100" rx="56" ry="70" />
      <text
        className="cartouche-initial"
        x="100"
        y="100"
        textAnchor="middle"
        dominantBaseline="central"
      >
        {initialOf(item.title)}
      </text>
      <path className="cartouche-rule thin" d="M100 6v6M100 188v6M18 100h-6M182 100h6" />
    </svg>
  )
}

export function ItemPlate({ item, withTicks = true }: { item: Item; withTicks?: boolean }) {
  return (
    <div className="plate">
      {withTicks && (
        <>
          <span className="crop-tick ct-tl" />
          <span className="crop-tick ct-tr" />
          <span className="crop-tick ct-bl" />
          <span className="crop-tick ct-br" />
        </>
      )}
      {item.plate ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.plate} alt={item.title} />
      ) : (
        <Cartouche item={item} />
      )}
    </div>
  )
}

/*
 * The play's mark at title size: its plate in an engraved roundel, or
 * the title's initial where there is no plate, so every page has one.
 * Sits beside the title on the phone leaf.
 */
export function ItemIcon({ item }: { item: Item }) {
  return (
    <span className="item-icon" aria-hidden="true">
      {item.plate ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.plate} alt="" />
      ) : (
        <span className="item-icon-initial">{initialOf(item.title)}</span>
      )}
    </span>
  )
}

/* The same mark, large and faint, behind the stamps: the page still
 * reads as this play's page while the area belongs to the stamps. */
export function ItemWatermark({ item }: { item: Item }) {
  return (
    <div className="item-watermark" aria-hidden="true">
      {item.plate ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.plate} alt="" />
      ) : (
        <span className="item-watermark-initial">{initialOf(item.title)}</span>
      )}
    </div>
  )
}
