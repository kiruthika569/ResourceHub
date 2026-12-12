export function validateBookingInput({ startAt, endAt, purpose, attendeeCount, capacity }, now = Date.now()) {
  const errors = {}
  const start = new Date(startAt).getTime()
  const end = new Date(endAt).getTime()

  if (!startAt || !Number.isFinite(start) || start <= now) {
    errors.startAt = 'Choose a start time in the future.'
  }
  if (!endAt || !Number.isFinite(end) || (Number.isFinite(start) && end <= start)) {
    errors.endAt = 'End time must be after the start time.'
  }
  if (!purpose?.trim()) errors.purpose = 'Enter a purpose for this booking.'
  if (attendeeCount !== '' && attendeeCount !== undefined) {
    const count = Number(attendeeCount)
    if (!Number.isInteger(count) || count < 1) {
      errors.attendeeCount = 'Enter a positive whole number.'
    } else if (count > capacity) {
      errors.attendeeCount = `Attendee count cannot exceed the resource capacity of ${capacity}.`
    }
  }
  return errors
}

export function toZonedTimestamp(localDateTime) {
  return new Date(localDateTime).toISOString()
}

export function canCancelBooking(booking, now = Date.now()) {
  return ['pending', 'approved'].includes(booking?.status) && new Date(booking.startAt).getTime() > now
}
