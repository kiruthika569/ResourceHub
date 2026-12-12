import assert from 'node:assert/strict'
import test from 'node:test'
import { canCancelBooking, toZonedTimestamp, validateBookingInput } from './bookingValidation.js'

const now = new Date('2030-01-01T11:00').getTime()
const futureTimestamp = new Date('2030-01-01T12:00').toISOString()
const pastTimestamp = new Date('2030-01-01T10:00').toISOString()
const valid = {
  startAt: '2030-01-01T12:00',
  endAt: '2030-01-01T13:00',
  purpose: 'Project meeting',
  attendeeCount: '',
  capacity: 12,
}

test('valid booking fields pass and optional attendee count may be omitted', () => {
  assert.deepEqual(validateBookingInput(valid, now), {})
})

test('booking validation rejects past start, end before start, and blank purpose', () => {
  const errors = validateBookingInput({
    ...valid,
    startAt: '2030-01-01T09:00',
    endAt: '2030-01-01T08:00',
    purpose: '  ',
  }, now)
  assert.match(errors.startAt, /future/)
  assert.match(errors.endAt, /after/)
  assert.match(errors.purpose, /purpose/)
})

test('attendee count must be a positive whole number within capacity', () => {
  assert.match(validateBookingInput({ ...valid, attendeeCount: '13' }, now).attendeeCount, /capacity/)
  assert.match(validateBookingInput({ ...valid, attendeeCount: '1.5' }, now).attendeeCount, /whole number/)
})

test('local datetime values are converted to explicit-zone ISO timestamps', () => {
  assert.match(toZonedTimestamp('2030-01-01T12:00'), /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/)
})

test('only future pending or approved bookings can be cancelled', () => {
  assert.equal(canCancelBooking({ status: 'pending', startAt: futureTimestamp }, now), true)
  assert.equal(canCancelBooking({ status: 'approved', startAt: futureTimestamp }, now), true)
  assert.equal(canCancelBooking({ status: 'rejected', startAt: futureTimestamp }, now), false)
  assert.equal(canCancelBooking({ status: 'approved', startAt: pastTimestamp }, now), false)
})
