import { StampAwaiting } from './Stamp'

/* The phone leaf's "awaiting inspection" mark, laid over the plate on a
 * page with no stamps yet. Once stamped, StampCluster takes over. */
export function StampOverlay({ onRecord, label }: { onRecord: () => void; label: string }) {
  return (
    <div
      style={{
        position: 'absolute',
        top: '52%',
        right: '8%',
        transform: 'rotate(-7deg)',
      }}
    >
      <StampAwaiting onClick={onRecord} label={label} />
    </div>
  )
}
