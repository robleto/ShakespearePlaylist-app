'use client'

import { useId } from 'react'

/*
 * Passport-style entry stamps.
 *
 * Each stamp is one SVG: an ink frame (seal, visa, postage, octagon,
 * oval) and its text, plus — on a full stamp — the play's plate printed
 * *in the stamp's ink*. The plate SVGs are black line art on a
 * transparent ground, so they're used as an alpha mask over a rect
 * filled with currentColor. The whole impression then gets the shared
 * #stamp-rough filter so it reads as pressed, not printed.
 *
 * Two tiers, by what matters most — theatre, then year, then the full
 * date, then the plate:
 *
 *   full     the first (or only) viewing of a play. Everything:
 *            play title, theatre, city, full date, plate.
 *   compact  every later viewing. Smaller, and only what's new:
 *            theatre as the headline, city, year. No title, no plate —
 *            the page already says which play it is.
 */

export type StampVariant = 'seal' | 'visa' | 'postage' | 'octagon' | 'oval'
export type StampTier = 'full' | 'compact'

export const STAMP_VARIANTS: StampVariant[] = ['seal', 'visa', 'postage', 'octagon', 'oval']

/** Muted inks, chosen to sit on cream paper next to the house vermilion. */
export const STAMP_INKS = ['#c43d2c', '#2e6a4c', '#2b4a86', '#b5762a', '#7b3556']

export type PassportStampProps = {
  variant: StampVariant
  tier: StampTier
  ink: string
  /** Play title — full tier only. */
  title: string
  /** Venue, falling back to the production company. */
  theatre: string
  city: string
  /** Formatted full date ("14 MAR 2024"), or '' if unrecorded. */
  date: string
  /** Four-digit year, or '' if unrecorded. */
  year: string
  plate: string | null
  /** Rendered width in px; height follows the variant's aspect. */
  width?: number
}

const DISPLAY = 'var(--font-display), Georgia, serif'
const MONO = 'var(--font-mono), ui-monospace, monospace'

/** Shrink long strings to fit instead of overflowing the frame. */
function fit(text: string, max: number, perChar: number) {
  return text.length * perChar > max
    ? { textLength: max, lengthAdjust: 'spacingAndGlyphs' as const }
    : {}
}

const upper = (s: string) => s.toUpperCase()

/** The play's engraving, inked in currentColor via an alpha mask. */
function InkedPlate({
  id,
  src,
  x,
  y,
  size,
  fallback,
}: {
  id: string
  src: string | null
  x: number
  y: number
  size: number
  fallback: string
}) {
  if (!src) {
    return (
      <text
        x={x + size / 2}
        y={y + size * 0.68}
        textAnchor="middle"
        fontFamily={DISPLAY}
        fontStyle="italic"
        fontSize={size * 0.56}
        fill="currentColor"
      >
        {fallback}
      </text>
    )
  }
  return (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" style={{ maskType: 'alpha' }}>
        <image
          href={src}
          x={x}
          y={y}
          width={size}
          height={size}
          preserveAspectRatio="xMidYMid meet"
        />
      </mask>
      <rect x={x} y={y} width={size} height={size} fill="currentColor" mask={`url(#${id})`} />
    </>
  )
}

function scallopPath(cx: number, cy: number, r: number, amp: number, bumps: number) {
  const pts: string[] = []
  for (let i = 0; i <= 360; i++) {
    const t = (i / 360) * Math.PI * 2
    const rr = r + amp * Math.cos(bumps * t)
    pts.push(`${(cx + rr * Math.cos(t)).toFixed(2)},${(cy + rr * Math.sin(t)).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
}

const octPoints = (w: number, h: number, o: number, c: number) =>
  `${c + o},${o} ${w - c - o},${o} ${w - o},${c + o} ${w - o},${h - c - o} ${w - c - o},${h - o} ${
    c + o
  },${h - o} ${o},${h - c - o} ${o},${c + o}`

/* ── shared text pieces ─────────────────────────────────────────── */

function Headline({
  x,
  y,
  text,
  size,
  max,
  display = true,
}: {
  x: number
  y: number
  text: string
  size: number
  max: number
  display?: boolean
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily={display ? DISPLAY : MONO}
      fontWeight={display ? 600 : 700}
      fontSize={size}
      letterSpacing={display ? 1 : 1.2}
      fill="currentColor"
      {...fit(text, max, size * (display ? 0.68 : 0.72))}
    >
      {text}
    </text>
  )
}

function Line({
  x,
  y,
  text,
  size,
  max,
  weight = 500,
}: {
  x: number
  y: number
  text: string
  size: number
  max: number
  weight?: number
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily={MONO}
      fontWeight={weight}
      fontSize={size}
      letterSpacing={size * 0.18}
      fill="currentColor"
      {...fit(text, max, size * 0.78)}
    >
      {text}
    </text>
  )
}

function ArcText({
  href,
  text,
  size,
  max,
  display,
}: {
  href: string
  text: string
  size: number
  max: number
  display?: boolean
}) {
  return (
    <text
      fontFamily={display ? DISPLAY : MONO}
      fontWeight={display ? 600 : 600}
      fontSize={size}
      letterSpacing={display ? 1.4 : 1.6}
      fill="currentColor"
    >
      <textPath
        href={href}
        startOffset="50%"
        textAnchor="middle"
        {...fit(text, max, size * (display ? 0.7 : 0.78))}
      >
        {text}
      </textPath>
    </text>
  )
}

/* ── the stamp ──────────────────────────────────────────────────── */

export function PassportStamp(props: PassportStampProps) {
  const { variant, tier, ink, width } = props
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')

  const title = upper(props.title.replace(/^The\s+/i, ''))
  const theatre = upper(props.theatre || 'Venue unrecorded')
  const city = upper(props.city)
  const date = upper(props.date || 'Date unrecorded')
  const year = props.year || 'N.D.'
  const initial = title.charAt(0)

  const common = {
    className: `pp-stamp ${tier}`,
    style: { color: ink },
    role: 'img' as const,
    'aria-label': [tier === 'full' ? props.title : null, props.theatre, props.city, props.date]
      .filter(Boolean)
      .join(' — '),
  }

  /* ── compact: theatre + city + year, no plate ── */
  if (tier === 'compact') {
    if (variant === 'seal') {
      return (
        <svg viewBox="0 0 170 170" width={width ?? 140} {...common}>
          <defs>
            <path id={`${uid}t`} d="M 27 85 A 58 58 0 0 1 143 85" />
            <path id={`${uid}b`} d="M 22 85 A 63 63 0 0 0 148 85" />
          </defs>
          <path
            d={scallopPath(85, 85, 80, 2.2, 34)}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <circle cx="85" cy="85" r="71" fill="none" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="85" cy="85" r="40" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <ArcText href={`#${uid}t`} text={theatre} size={13} max={165} display />
          {city && <ArcText href={`#${uid}b`} text={city} size={9} max={150} />}
          <Headline x={85} y={97} text={year} size={30} max={70} />
        </svg>
      )
    }
    if (variant === 'visa') {
      return (
        <svg viewBox="0 0 230 116" width={width ?? 184} {...common}>
          <rect
            x="2"
            y="2"
            width="226"
            height="112"
            rx="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          />
          <rect
            x="8"
            y="8"
            width="214"
            height="100"
            rx="9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
          <Headline x={115} y={40} text={theatre} size={21} max={196} />
          {city && <Line x={115} y={56} text={city} size={8.5} max={180} />}
          <line x1="24" y1="66" x2="206" y2="66" stroke="currentColor" strokeWidth="1" />
          <Headline x={115} y={96} text={year} size={24} max={120} display={false} />
        </svg>
      )
    }
    if (variant === 'postage') {
      return (
        <svg viewBox="0 0 150 150" width={width ?? 124} {...common}>
          <rect
            x="6"
            y="6"
            width="138"
            height="138"
            rx="2"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeDasharray="0 9.2"
            strokeLinecap="round"
          />
          <rect
            x="14"
            y="14"
            width="122"
            height="122"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <Headline x={75} y={62} text={year} size={34} max={100} />
          <line x1="28" y1="76" x2="122" y2="76" stroke="currentColor" strokeWidth="1" />
          <Headline x={75} y={98} text={theatre} size={15} max={104} />
          {city && <Line x={75} y={114} text={city} size={7.5} max={100} />}
        </svg>
      )
    }
    if (variant === 'octagon') {
      return (
        <svg viewBox="0 0 210 120" width={width ?? 170} {...common}>
          <polygon
            points={octPoints(210, 120, 2, 22)}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
          />
          <polygon
            points={octPoints(210, 120, 8, 20)}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
          <Headline x={105} y={42} text={theatre} size={19} max={164} />
          {city && <Line x={105} y={57} text={city} size={8} max={160} />}
          <rect x="40" y="70" width="130" height="28" fill="currentColor" />
          <text
            x="105"
            y="91"
            textAnchor="middle"
            fontFamily={MONO}
            fontWeight={700}
            fontSize="18"
            letterSpacing="3"
            style={{ fill: 'var(--paper)' }}
          >
            {year}
          </text>
        </svg>
      )
    }
    // oval
    return (
      <svg viewBox="0 0 220 130" width={width ?? 176} {...common}>
        <defs>
          <path id={`${uid}t`} d="M 28 65 A 82 46 0 0 1 192 65" />
          <path id={`${uid}b`} d="M 22 65 A 88 52 0 0 0 198 65" />
        </defs>
        <ellipse
          cx="110"
          cy="65"
          rx="106"
          ry="61"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
        />
        <ellipse
          cx="110"
          cy="65"
          rx="98"
          ry="54"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <ArcText href={`#${uid}t`} text={theatre} size={14} max={170} display />
        {city && <ArcText href={`#${uid}b`} text={city} size={9} max={160} />}
        <Headline x={110} y={76} text={year} size={28} max={90} />
      </svg>
    )
  }

  /* ── full: title, theatre, city, full date, plate ── */
  if (variant === 'seal') {
    return (
      <svg viewBox="0 0 200 200" width={width ?? 188} {...common}>
        <defs>
          <path id={`${uid}t`} d="M 31 100 A 69 69 0 0 1 169 100" />
          <path id={`${uid}b`} d="M 26 100 A 74 74 0 0 0 174 100" />
        </defs>
        <path
          d={scallopPath(100, 100, 94, 2.6, 40)}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
        />
        <circle cx="100" cy="100" r="84" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="55" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <ArcText href={`#${uid}t`} text={theatre} size={15} max={196} display />
        <ArcText href={`#${uid}b`} text={date} size={10.5} max={170} />
        <InkedPlate id={`${uid}p`} src={props.plate} x={72} y={58} size={56} fallback={initial} />
        <Headline x={100} y={130} text={title} size={13} max={92} />
        {city && <Line x={100} y={142} text={city} size={6.5} max={84} />}
      </svg>
    )
  }

  if (variant === 'visa') {
    return (
      <svg viewBox="0 0 240 180" width={width ?? 232} {...common}>
        <rect
          x="2"
          y="2"
          width="236"
          height="176"
          rx="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
        />
        <rect
          x="9"
          y="9"
          width="222"
          height="162"
          rx="10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <Headline x={120} y={36} text={title} size={22} max={196} />
        <line x1="22" y1="46" x2="218" y2="46" stroke="currentColor" strokeWidth="1" />
        <InkedPlate id={`${uid}p`} src={props.plate} x={92} y={50} size={56} fallback={initial} />
        <Headline x={120} y={124} text={theatre} size={16} max={196} />
        {city && <Line x={120} y={137} text={city} size={8} max={180} />}
        <line x1="22" y1="145" x2="218" y2="145" stroke="currentColor" strokeWidth="1" />
        <Line x={120} y={162} text={date} size={11} max={180} weight={700} />
      </svg>
    )
  }

  if (variant === 'postage') {
    return (
      <svg viewBox="0 0 170 222" width={width ?? 156} {...common}>
        <rect
          x="6"
          y="6"
          width="158"
          height="210"
          rx="2"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeDasharray="0 9.4"
          strokeLinecap="round"
        />
        <rect
          x="14"
          y="14"
          width="142"
          height="194"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <rect
          x="24"
          y="24"
          width="122"
          height="92"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <InkedPlate id={`${uid}p`} src={props.plate} x={45} y={28} size={80} fallback={initial} />
        <Headline x={85} y={138} text={title} size={18} max={126} />
        <Headline x={85} y={158} text={theatre} size={12.5} max={126} />
        {city && <Line x={85} y={171} text={city} size={7} max={120} />}
        <Line x={85} y={192} text={date} size={10.5} max={124} weight={700} />
      </svg>
    )
  }

  if (variant === 'octagon') {
    return (
      <svg viewBox="0 0 224 184" width={width ?? 210} {...common}>
        <polygon
          points={octPoints(224, 184, 2, 26)}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
        />
        <polygon
          points={octPoints(224, 184, 9, 23)}
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <Headline x={112} y={38} text={title} size={20} max={164} />
        <InkedPlate id={`${uid}p`} src={props.plate} x={87} y={44} size={50} fallback={initial} />
        <Headline x={112} y={114} text={theatre} size={15} max={176} />
        {city && <Line x={112} y={127} text={city} size={7.5} max={170} />}
        <rect x="24" y="138" width="176" height="22" fill="currentColor" />
        <text
          x="112"
          y="153.5"
          textAnchor="middle"
          fontFamily={MONO}
          fontWeight={700}
          fontSize="11.5"
          letterSpacing="2"
          style={{ fill: 'var(--paper)' }}
          {...fit(date, 164, 11)}
        >
          {date}
        </text>
      </svg>
    )
  }

  // oval
  return (
    <svg viewBox="0 0 236 166" width={width ?? 220} {...common}>
      <defs>
        <path id={`${uid}t`} d="M 28 83 A 90 56 0 0 1 208 83" />
        <path id={`${uid}b`} d="M 22 83 A 96 62 0 0 0 214 83" />
      </defs>
      <ellipse
        cx="118"
        cy="83"
        rx="114"
        ry="79"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
      />
      <ellipse
        cx="118"
        cy="83"
        rx="106"
        ry="71"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <ArcText href={`#${uid}t`} text={theatre} size={15} max={176} display />
      <ArcText href={`#${uid}b`} text={date} size={10} max={160} />
      <InkedPlate id={`${uid}p`} src={props.plate} x={96} y={40} size={44} fallback={initial} />
      <Headline x={118} y={102} text={title} size={14} max={110} />
      {city && <Line x={118} y={114} text={city} size={6.5} max={104} />}
    </svg>
  )
}
