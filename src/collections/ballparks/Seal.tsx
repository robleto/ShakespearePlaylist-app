/**
 * Diamond seal — outer and inner rings, an infield diamond with bases
 * and mound, foul lines out to an outfield fence, xxx for the thirty
 * parks, circumscript and registry crosses. Uses currentColor so it
 * inherits ink/paper inversion.
 */
export function Seal({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ color: 'var(--ink)' }}>
      <circle cx="60" cy="60" r="58" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle
        cx="60"
        cy="60"
        r="54"
        fill="none"
        stroke="currentColor"
        strokeWidth=".5"
        opacity=".5"
      />
      <circle cx="60" cy="60" r="38" fill="none" stroke="currentColor" strokeWidth=".75" />
      {/* fence, foul lines, infield */}
      <path
        d="M 27.5 51.5 A 46 46 0 0 1 92.5 51.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path d="M 27.5 51.5 L 60 84 L 92.5 51.5" fill="none" stroke="currentColor" strokeWidth="1" />
      <path
        d="M 60 84 L 80 64 L 60 44 L 40 64 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      {[
        [80, 64],
        [60, 44],
        [40, 64],
      ].map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x - 1.8}
          y={y - 1.8}
          width="3.6"
          height="3.6"
          fill="currentColor"
          transform={`rotate(45 ${x} ${y})`}
        />
      ))}
      <path d="M 57.6 82 H 62.4 V 84.4 L 60 86.4 L 57.6 84.4 Z" fill="currentColor" />
      <circle cx="60" cy="65" r="2" fill="none" stroke="currentColor" strokeWidth=".75" />
      <text
        x="60"
        y="34"
        textAnchor="middle"
        fontFamily="var(--font-display), serif"
        fontSize="9"
        fontStyle="italic"
        fill="currentColor"
      >
        xxx
      </text>
      <defs>
        <path id="bp-seal-arc-top" d="M 14 60 A 46 46 0 0 1 106 60" fill="none" />
        <path id="bp-seal-arc-bot" d="M 18 64 A 42 42 0 0 0 102 64" fill="none" />
      </defs>
      <text
        fontFamily="var(--font-mono), monospace"
        fontSize="6.2"
        letterSpacing="2.2"
        fill="currentColor"
      >
        <textPath href="#bp-seal-arc-top" startOffset="50%" textAnchor="middle">
          MAJOR LEAGUE · BALLPARKS
        </textPath>
      </text>
      <text
        fontFamily="var(--font-mono), monospace"
        fontSize="5.2"
        letterSpacing="2"
        fill="currentColor"
        opacity=".7"
      >
        <textPath href="#bp-seal-arc-bot" startOffset="50%" textAnchor="middle">
          SEDI · SPECTAVI · CLAMAVI
        </textPath>
      </text>
      {[
        [6, 6],
        [114, 6],
        [6, 114],
        [114, 114],
      ].map(([x, y], i) => (
        <g key={i} stroke="currentColor" strokeWidth=".6">
          <line x1={x - 3} y1={y} x2={x + 3} y2={y} />
          <line x1={x} y1={y - 3} x2={x} y2={y + 3} />
        </g>
      ))}
    </svg>
  )
}
