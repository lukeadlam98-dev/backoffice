export default function Progress({ value, colour, marker, thin }) {
  return (
    <div className={'bar' + (thin ? ' thin' : '')} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin="0" aria-valuemax="100">
      <i style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: colour || 'var(--done)' }} />
      {marker != null && <b style={{ left: `${marker * 100}%` }} title="Where we are in the quarter" />}
    </div>
  )
}
