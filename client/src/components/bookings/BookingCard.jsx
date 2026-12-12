import { CalendarDays, MapPin, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDateTime } from '../../utils/date'
import StatusBadge from '../common/StatusBadge'
import BookingActions from './BookingActions'

export default function BookingCard({ booking, onCancelled }) {
  const resource = booking.resourceId
  return (
    <article className="booking-card">
      <div className="booking-card__main">
        <div className="booking-card__heading"><div><span className="resource-card__type">{resource?.type || 'Campus resource'}</span><h2>{resource?.name || 'Resource unavailable'}</h2></div><StatusBadge status={booking.status} /></div>
        <p className="booking-card__purpose">{booking.purpose}</p>
        <div className="booking-card__facts">
          <span><CalendarDays size={15} />{formatDateTime(booking.startAt)} – {formatDateTime(booking.endAt)}</span>
          {resource?.location && <span><MapPin size={15} />{resource.location}</span>}
          {booking.attendeeCount !== undefined && <span><Users size={15} />{booking.attendeeCount} attendees</span>}
        </div>
        {booking.status === 'rejected' && booking.rejectionReason && <p className="booking-card__reason"><strong>Reason:</strong> {booking.rejectionReason}</p>}
      </div>
      <div className="booking-card__actions">
        <Link className="button button--secondary button--small" to={`/app/bookings/${booking._id}`}>Details</Link>
        <BookingActions booking={booking} onCancelled={onCancelled} />
      </div>
    </article>
  )
}
