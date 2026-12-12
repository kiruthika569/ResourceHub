import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, MapPin, UserRound, Users } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { bookingsApi } from '../../api/bookings'
import { getErrorMessage } from '../../api/http'
import Alert from '../../components/common/Alert'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import StatusBadge from '../../components/common/StatusBadge'
import BookingActions from '../../components/bookings/BookingActions'
import { formatDateTime } from '../../utils/date'

export default function BookingDetailsPage() {
  const { id } = useParams()
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true
    bookingsApi.get(id)
      .then(({ data }) => { if (active) setResult({ id, booking: data.booking, error: '' }) })
      .catch((error) => { if (active) setResult({ id, booking: null, error: getErrorMessage(error) }) })
    return () => { active = false }
  }, [id])

  if (result?.id !== id) return <LoadingSpinner label="Loading booking details" />
  if (result.error) return <><Link className="back-link" to="/app/bookings"><ArrowLeft size={16} /> My bookings</Link><Alert>{result.error}</Alert></>

  const { booking } = result
  const resource = booking.resourceId
  const requester = booking.requestedBy
  return (
    <>
      <Link className="back-link" to="/app/bookings"><ArrowLeft size={16} /> My bookings</Link>
      <article className="booking-detail panel">
        <header className="booking-detail__heading"><div><p className="eyebrow">BOOKING DETAILS</p><h1>{resource?.name || 'Campus resource'}</h1></div><StatusBadge status={booking.status} /></header>
        <p className="booking-detail__purpose">{booking.purpose}</p>
        <div className="booking-detail__grid">
          <div><CalendarDays size={18} /><span><small>Start</small><strong>{formatDateTime(booking.startAt)}</strong></span></div>
          <div><CalendarDays size={18} /><span><small>End</small><strong>{formatDateTime(booking.endAt)}</strong></span></div>
          <div><MapPin size={18} /><span><small>Location</small><strong>{resource?.location || 'Not available'}</strong></span></div>
          {booking.attendeeCount !== undefined && <div><Users size={18} /><span><small>Attendees</small><strong>{booking.attendeeCount}</strong></span></div>}
          {requester && <div><UserRound size={18} /><span><small>Requested by</small><strong>{requester.name}</strong></span></div>}
        </div>
        {booking.status === 'rejected' && booking.rejectionReason && <div className="booking-rejection"><strong>Rejection reason</strong><p>{booking.rejectionReason}</p></div>}
        <div className="booking-detail__actions">
          <BookingActions booking={booking} onCancelled={(updatedBooking) => setResult({
            id,
            booking: {
              ...booking,
              ...updatedBooking,
              resourceId: booking.resourceId,
              requestedBy: booking.requestedBy,
            },
            error: '',
          })} />
        </div>
      </article>
    </>
  )
}
