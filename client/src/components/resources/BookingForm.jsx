import { useState } from 'react'
import { bookingsApi, } from '../../api/bookings'
import { resourcesApi } from '../../api/resources'
import { getErrorMessage } from '../../api/http'
import { toZonedTimestamp, validateBookingInput } from '../../utils/bookingValidation'
import Alert from '../common/Alert'
import Button from '../common/Button'
import FormField from '../common/FormField'

const emptyValues = { startAt: '', endAt: '', purpose: '', attendeeCount: '' }

export default function BookingForm({ resource }) {
  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState({})
  const [availability, setAvailability] = useState(null)
  const [availabilityLoading, setAvailabilityLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState(null)

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setAvailability(null)
    setMessage(null)
  }

  function validate() {
    const nextErrors = validateBookingInput({ ...values, capacity: resource.capacity })
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function checkAvailability() {
    if (!validate()) return
    setAvailabilityLoading(true)
    setAvailability(null)
    setMessage(null)
    try {
      const { data } = await resourcesApi.availability(resource._id, {
        startAt: toZonedTimestamp(values.startAt),
        endAt: toZonedTimestamp(values.endAt),
      })
      setAvailability(data.available)
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) })
    } finally {
      setAvailabilityLoading(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    setMessage(null)
    const payload = {
      resourceId: resource._id,
      startAt: toZonedTimestamp(values.startAt),
      endAt: toZonedTimestamp(values.endAt),
      purpose: values.purpose.trim(),
      ...(values.attendeeCount === '' ? {} : { attendeeCount: Number(values.attendeeCount) }),
    }
    try {
      await bookingsApi.create(payload)
      setMessage({ type: 'success', text: 'Booking request submitted. Its status is pending review.' })
      setValues(emptyValues)
      setErrors({})
      setAvailability(null)
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error, 'Booking could not be submitted.') })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="booking-form-card">
      <div className="booking-form-card__heading"><h2>Request this resource</h2><p>Choose a time and tell us what you need it for.</p></div>
      {message && <Alert variant={message.type}>{message.text}</Alert>}
      {availability !== null && <Alert variant={availability ? 'success' : 'info'}>{availability ? 'This resource appears available for that time. The request will be checked again when submitted.' : 'This resource is already booked for some of that time. Try another slot.'}</Alert>}
      <form className="booking-form" onSubmit={submit}>
        <div className="booking-form__row">
          <FormField id="startAt" name="startAt" type="datetime-local" label="Start date and time" value={values.startAt} onChange={update} error={errors.startAt} required />
          <FormField id="endAt" name="endAt" type="datetime-local" label="End date and time" value={values.endAt} onChange={update} error={errors.endAt} required />
        </div>
        <FormField id="purpose" name="purpose" label="Booking purpose" value={values.purpose} onChange={update} error={errors.purpose} placeholder="What will this resource be used for?" required />
        <FormField id="attendeeCount" name="attendeeCount" type="number" label="Attendees (optional)" value={values.attendeeCount} onChange={update} error={errors.attendeeCount} min="1" max={resource.capacity} step="1" hint={`Resource capacity: ${resource.capacity}`} />
        <div className="booking-form__actions">
          <Button type="button" variant="secondary" onClick={checkAvailability} loading={availabilityLoading}>Check availability</Button>
          <Button type="submit" loading={submitting}>Submit request</Button>
        </div>
      </form>
    </section>
  )
}
