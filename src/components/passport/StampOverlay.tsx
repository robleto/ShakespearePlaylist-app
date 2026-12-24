import { StampAwaiting } from './Stamp'

/* The phone leaf's "awaiting inspection" mark, centred in the stamp area
 * (over the faint watermark) on a page with no stamps yet. Once stamped,
 * StampCluster takes over. */
export function StampOverlay({ onRecord, label }: { onRecord: () => void; label: string }) {
  return (
    <div
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%) rotate(-7deg)',
      }}
    >
      <StampAwaiting onClick={onRecord} label={label} />
    </div>
  )
}
