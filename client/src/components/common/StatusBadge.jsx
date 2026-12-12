const statusLabels = {
  approved: 'Approved',
  pending: 'Pending',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  active: 'Active',
  inactive: 'Inactive',
}

export default function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase()
  return (
    <span className={`status-badge status-badge--${normalized}`}>
      <span className="status-badge__dot" aria-hidden="true" />
      {statusLabels[normalized] || status}
    </span>
  )
}
