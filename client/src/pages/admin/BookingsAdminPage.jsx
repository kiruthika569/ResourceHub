import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Check, Clock3, Eye, MapPin, UserRound, Users, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { bookingsApi } from '../../api/bookings'
import { resourcesApi } from '../../api/resources'
import { getErrorMessage } from '../../api/http'
import Alert from '../../components/common/Alert'
import Button from '../../components/common/Button'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import EmptyState from '../../components/common/EmptyState'
import FormField from '../../components/common/FormField'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Pagination from '../../components/common/Pagination'
import StatusBadge from '../../components/common/StatusBadge'
import { canCancelBooking } from '../../utils/bookingValidation'
import { formatDateTime } from '../../utils/date'

const statuses = ['pending', 'approved', 'rejected', 'cancelled']

function localDateStart(date) {
  return date ? new Date(`${date}T00:00:00`).toISOString() : ''
}

function localDateEndExclusive(date) {
  if (!date) return ''
  const end = new Date(`${date}T00:00:00`)
  end.setDate(end.getDate() + 1)
  return end.toISOString()
}

function BookingDetailsDialog({ booking, onClose, onAction }) {
  const resource = booking.resourceId
  const requester = booking.requestedBy
  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="booking-admin-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-booking-title">
        <header className="booking-admin-dialog__heading"><div><p className="eyebrow">REQUEST DETAILS</p><h2 id="admin-booking-title">{resource?.name || 'Campus resource'}</h2></div><button type="button" onClick={onClose} aria-label="Close details"><X size={20} /></button></header>
        <div className="booking-admin-dialog__meta"><StatusBadge status={booking.status} /><span><CalendarDays size={14} />{formatDateTime(booking.startAt)} – {formatDateTime(booking.endAt)}</span></div>
        <div className="booking-admin-dialog__facts">
          <div><UserRound size={16} /><span><small>Requested by</small><strong>{requester?.name || 'Unknown requester'}</strong><small>{requester?.email || 'Email unavailable'}{requester?.department ? ` · ${requester.department}` : ''}</small></span></div>
          <div><MapPin size={16} /><span><small>Location</small><strong>{resource?.location || 'Not available'}</strong></span></div>
          {booking.attendeeCount !== undefined && <div><Users size={16} /><span><small>Attendees</small><strong>{booking.attendeeCount}{resource?.capacity ? ` / ${resource.capacity}` : ''}</strong></span></div>}
        </div>
        <div className="booking-admin-dialog__purpose"><small>Purpose</small><p>{booking.purpose}</p></div>
        {booking.status === 'rejected' && booking.rejectionReason && <div className="booking-rejection"><strong>Rejection reason</strong><p>{booking.rejectionReason}</p></div>}
        <div className="booking-admin-dialog__actions">
          {booking.status === 'pending' && <>
            <Button type="button" variant="danger" onClick={() => onAction(booking, 'reject')}>Reject</Button>
            <Button type="button" variant="primary" onClick={() => onAction(booking, 'approve')}><Check size={15} /> Approve</Button>
          </>}
          {canCancelBooking(booking) && <Button type="button" variant="danger" onClick={() => onAction(booking, 'cancel')}>Cancel booking</Button>}
        </div>
      </section>
    </div>
  )
}

export default function BookingsAdminPage() {
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState({
    status: searchParams.get('status') || '',
    resourceId: '',
    fromDate: '',
    toDate: '',
  })
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState(null)
  const [resources, setResources] = useState([])
  const [resourceError, setResourceError] = useState('')
  const [selected, setSelected] = useState(null)
  const [action, setAction] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const params = useMemo(() => ({
    page,
    limit: 10,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.resourceId ? { resourceId: filters.resourceId } : {}),
    ...(filters.fromDate ? { from: localDateStart(filters.fromDate) } : {}),
    ...(filters.toDate ? { to: localDateEndExclusive(filters.toDate) } : {}),
  }), [page, filters])
  const key = `${JSON.stringify(params)}:${refresh}`

  useEffect(() => {
    let active = true
    resourcesApi.list({ page: 1, limit: 100 })
      .then(({ data }) => { if (active) setResources(data.resources || []) })
      .catch((requestError) => { if (active) setResourceError(getErrorMessage(requestError)) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    bookingsApi.list(params)
      .then(({ data }) => { if (active) setResult({ key, data, error: '' }) })
      .catch((requestError) => { if (active) setResult({ key, data: null, error: getErrorMessage(requestError) }) })
    return () => { active = false }
  }, [params, key])

  const loading = result?.key !== key
  const bookings = result?.data?.bookings || []
  const pagination = result?.data?.pagination

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
    setPage(1)
    setNotice('')
  }

  function requestAction(booking, type) {
    setAction({ booking, type })
    setError('')
    setRejectionReason('')
  }

  async function confirmAction() {
    if (!action) return
    if (action.type === 'reject' && !rejectionReason.trim()) {
      setError('A reason is required to reject a booking.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      if (action.type === 'cancel') await bookingsApi.cancel(action.booking._id)
      else await bookingsApi.decide(action.booking._id, {
        decision: action.type,
        ...(action.type === 'reject' ? { rejectionReason: rejectionReason.trim() } : {}),
      })
      setNotice(action.type === 'cancel' ? 'Booking cancelled.' : `Booking ${action.type === 'approve' ? 'approved' : 'rejected'}.`)
      setSelected(null)
      setAction(null)
      setRefresh((value) => value + 1)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
      setAction(null)
      setRefresh((value) => value + 1)
    } finally {
      setSubmitting(false)
    }
  }

  const confirmTitle = action?.type === 'approve' ? 'Approve this booking?' : action?.type === 'reject' ? 'Reject this booking?' : 'Cancel this booking?'
  const confirmLabel = action?.type === 'approve' ? 'Approve booking' : action?.type === 'reject' ? 'Reject booking' : 'Cancel booking'

  return (
    <>
      <header className="page-heading page-heading--row">
        <div><p className="eyebrow">REQUEST QUEUE</p><h1>Manage bookings</h1><p className="text-muted">Review requests, apply filters, and resolve booking decisions.</p></div>
        <span className="directory-count">{pagination?.total ?? '—'} requests</span>
      </header>
      {notice && <Alert variant="success" className="page-notice">{notice}</Alert>}
      {error && !action && <Alert className="page-notice">{error}</Alert>}
      {resourceError && <Alert className="page-notice">{resourceError}</Alert>}
      <section className="booking-admin-filters" aria-label="Booking filters">
        <label><span>Status</span><select name="status" value={filters.status} onChange={updateFilter}><option value="">All statuses</option>{statuses.map((status) => <option value={status} key={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></label>
        <label><span>Resource</span><select name="resourceId" value={filters.resourceId} onChange={updateFilter}><option value="">All resources</option>{resources.map((resource) => <option value={resource._id} key={resource._id}>{resource.name}</option>)}</select></label>
        <label><span>From</span><input type="date" name="fromDate" value={filters.fromDate} onChange={updateFilter} /></label>
        <label><span>To</span><input type="date" name="toDate" value={filters.toDate} min={filters.fromDate || undefined} onChange={updateFilter} /></label>
      </section>
      {loading && <LoadingSpinner label="Loading booking requests" />}
      {!loading && result?.error && <Alert>{result.error}</Alert>}
      {!loading && !result?.error && bookings.length === 0 && <div className="card"><EmptyState title="No booking requests found" description="Try adjusting the filters or check back when new requests arrive." /></div>}
      {!loading && !result?.error && bookings.length > 0 && (
        <>
          <div className="admin-booking-list">{bookings.map((booking) => (
            <article className="admin-booking-card" key={booking._id}>
              <div className="admin-booking-card__main">
                <div className="admin-booking-card__heading"><span className="admin-booking-card__resource">{booking.resourceId?.name || 'Campus resource'}</span><StatusBadge status={booking.status} /></div>
                <div className="admin-booking-card__summary"><span><UserRound size={14} />{booking.requestedBy?.name || 'Unknown requester'}</span><span><Clock3 size={14} />{formatDateTime(booking.startAt)} – {formatDateTime(booking.endAt)}</span></div>
                <p>{booking.purpose}</p>
                <div className="admin-booking-card__meta">{booking.resourceId?.location && <span><MapPin size={13} />{booking.resourceId.location}</span>}{booking.attendeeCount !== undefined && <span><Users size={13} />{booking.attendeeCount} attendees</span>}</div>
              </div>
              <div className="admin-booking-card__actions">
                <Button type="button" variant="secondary" className="button--small" onClick={() => setSelected(booking)}><Eye size={14} /> Details</Button>
                {booking.status === 'pending' && <>
                  <Button type="button" variant="danger" className="button--small" onClick={() => requestAction(booking, 'reject')}><X size={14} /> Reject</Button>
                  <Button type="button" variant="primary" className="button--small" onClick={() => requestAction(booking, 'approve')}><Check size={14} /> Approve</Button>
                </>}
                {canCancelBooking(booking) && <Button type="button" variant="danger" className="button--small" onClick={() => requestAction(booking, 'cancel')}>Cancel</Button>}
              </div>
            </article>
          ))}</div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
      {selected && <BookingDetailsDialog booking={selected} onClose={() => setSelected(null)} onAction={requestAction} />}
      <ConfirmDialog
        open={Boolean(action)}
        title={confirmTitle}
        confirmLabel={confirmLabel}
        danger={action?.type !== 'approve'}
        loading={submitting}
        onConfirm={confirmAction}
        onCancel={() => { setAction(null); setError('') }}
      >
        {action?.type === 'reject' ? (
          <div className="decision-reason">
            <p>Provide a reason so the requester understands the decision.</p>
            <FormField id="rejection-reason" label="Rejection reason"><textarea id="rejection-reason" value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} rows="3" required /></FormField>
            {error && <Alert>{error}</Alert>}
          </div>
        ) : (
          <p>{action?.type === 'approve' ? 'This will approve the pending request for the selected time slot.' : 'This will cancel the upcoming booking.'}</p>
        )}
      </ConfirmDialog>
    </>
  )
}
