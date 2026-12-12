import { useState } from 'react'
import { bookingsApi } from '../../api/bookings'
import { getErrorMessage } from '../../api/http'
import { canCancelBooking } from '../../utils/bookingValidation'
import Alert from '../common/Alert'
import Button from '../common/Button'
import ConfirmDialog from '../common/ConfirmDialog'

export default function BookingActions({ booking, onCancelled, label = 'Cancel booking' }) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function cancel() {
    setLoading(true)
    setMessage('')
    try {
      const { data } = await bookingsApi.cancel(booking._id)
      setDialogOpen(false)
      onCancelled(data.booking)
    } catch (error) {
      setDialogOpen(false)
      setMessage(getErrorMessage(error, 'Booking could not be cancelled.'))
    } finally {
      setLoading(false)
    }
  }

  if (!canCancelBooking(booking)) return message ? <Alert>{message}</Alert> : null
  return (
    <>
      {message && <Alert>{message}</Alert>}
      <Button type="button" variant="danger" className="button--small" onClick={() => setDialogOpen(true)}>{label}</Button>
      <ConfirmDialog
        open={dialogOpen}
        title="Cancel this booking?"
        confirmLabel="Cancel booking"
        danger
        loading={loading}
        onConfirm={cancel}
        onCancel={() => setDialogOpen(false)}
      >
        This action will cancel the booking request for {booking.resourceId?.name || 'this resource'}.
      </ConfirmDialog>
    </>
  )
}
