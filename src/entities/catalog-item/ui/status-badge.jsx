import { STATUS_META } from '../../../shared/data/demo-content'

export default function StatusBadge({ status, className = '' }) {
  const meta = STATUS_META[status] ?? STATUS_META.want_to_watch

  return (
    <span className={`status-badge status-badge--${meta.tone} ${className}`.trim()}>
      <span className="status-badge__dot" aria-hidden="true" />
      {meta.label}
    </span>
  )
}
