import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';

const BLOCKING_STATUSES = ['pending', 'approved'];
const DEFAULT_PAGE_SIZE = 10;
const MAX_TRANSACTION_ATTEMPTS = 3;

export class BookingError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function isTransientTransactionError(error) {
  return (
    error?.hasErrorLabel?.('TransientTransactionError') ||
    error?.errorLabels?.includes('TransientTransactionError') ||
    error?.code === 112
  );
}

function bookingQuery(query) {
  return query
    .populate('resourceId', 'name type location capacity')
    .populate('requestedBy', 'name email role department')
    .populate('reviewedBy', 'name email role');
}

function intervalFilter(resourceId, startAt, endAt) {
  return {
    resourceId,
    status: { $in: BLOCKING_STATUSES },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  };
}

export async function checkAvailability(resourceId, startAt, endAt) {
  const resource = await Resource.findOne({ _id: resourceId, isActive: true }).lean();
  if (!resource) throw new BookingError('Active resource not found', 404);
  const conflict = await Booking.findOne(intervalFilter(resourceId, startAt, endAt)).lean();
  return { resource, available: !conflict };
}

export async function createBooking({ resourceId, requestedBy, startAt, endAt, purpose, attendeeCount }) {
  const session = await mongoose.startSession();
  let lastError;
  try {
    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
      try {
        session.startTransaction();
        const resource = await Resource.findOneAndUpdate(
          { _id: resourceId, isActive: true },
          { $inc: { bookingVersion: 1 } },
          { new: true, session }
        );
        if (!resource) {
          const existing = await Resource.findById(resourceId).session(session).lean();
          throw new BookingError(
            existing ? 'Resource is inactive' : 'Resource not found',
            404
          );
        }
        if (attendeeCount !== undefined && attendeeCount > resource.capacity) {
          throw new BookingError('Attendee count exceeds resource capacity', 400);
        }

        const conflict = await Booking.findOne(intervalFilter(resourceId, startAt, endAt))
          .session(session)
          .lean();
        if (conflict) throw new BookingError('Resource is not available for this time slot', 409);

        const [booking] = await Booking.create(
          [
            {
              resourceId,
              requestedBy,
              startAt,
              endAt,
              purpose: purpose.trim(),
              ...(attendeeCount === undefined ? {} : { attendeeCount }),
            },
          ],
          { session }
        );
        await session.commitTransaction();
        return booking;
      } catch (error) {
        lastError = error;
        if (session.inTransaction()) await session.abortTransaction();
        if (!isTransientTransactionError(error) || attempt === MAX_TRANSACTION_ATTEMPTS) {
          if (isTransientTransactionError(error)) {
            throw new BookingError('Booking could not be serialized; please retry', 409);
          }
          throw error;
        }
      }
    }
    throw lastError;
  } finally {
    await session.endSession();
  }
}

function pageOptions(query) {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || DEFAULT_PAGE_SIZE;
  return { page, limit, skip: (page - 1) * limit };
}

function pagination(page, limit, total) {
  return { page, limit, total, pages: Math.ceil(total / limit) };
}

export async function listMyBookings(userId, query) {
  const filter = { requestedBy: userId };
  if (query.status) filter.status = query.status;
  if (query.resourceId) filter.resourceId = query.resourceId;
  if (query.from || query.to) {
    filter.startAt = {};
    if (query.from) filter.startAt.$gte = new Date(query.from);
    if (query.to) filter.startAt.$lt = new Date(query.to);
  }
  const { page, limit, skip } = pageOptions(query);
  const [bookings, total] = await Promise.all([
    bookingQuery(Booking.find(filter))
      .sort({ startAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);
  return { bookings, pagination: pagination(page, limit, total) };
}

export async function listAllBookings(query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.resourceId) filter.resourceId = query.resourceId;
  if (query.from || query.to) {
    filter.startAt = {};
    if (query.from) filter.startAt.$gte = new Date(query.from);
    if (query.to) filter.startAt.$lt = new Date(query.to);
  }
  const { page, limit, skip } = pageOptions(query);
  const [bookings, total] = await Promise.all([
    bookingQuery(Booking.find(filter))
      .sort({ startAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);
  return { bookings, pagination: pagination(page, limit, total) };
}

export async function getBooking(id, user) {
  const booking = await bookingQuery(Booking.findById(id)).lean();
  if (!booking) throw new BookingError('Booking not found', 404);
  const ownerId = booking.requestedBy?._id ?? booking.requestedBy;
  if (user.role !== 'admin' && String(ownerId) !== user.id) {
    throw new BookingError('Booking not found', 404);
  }
  return booking;
}

export async function decideBooking(id, { decision, rejectionReason }, reviewerId) {
  const now = new Date();
  const filter = { _id: id, status: 'pending' };
  if (decision === 'approve') filter.startAt = { $gt: now };
  const update = {
    $set: {
      status: decision === 'approve' ? 'approved' : 'rejected',
      reviewedBy: reviewerId,
      reviewedAt: now,
      ...(decision === 'reject' ? { rejectionReason: rejectionReason.trim() } : {}),
    },
  };
  const booking = await Booking.findOneAndUpdate(filter, update, {
    new: true,
    runValidators: true,
  });
  if (booking) return booking;
  const existing = await Booking.findById(id).lean();
  if (!existing) throw new BookingError('Booking not found', 404);
  throw new BookingError(
    existing.status !== 'pending'
      ? 'Booking is no longer pending'
      : 'A booking cannot be approved after it has started',
    409
  );
}

export async function cancelBooking(id, user) {
  const now = new Date();
  const filter = {
    _id: id,
    status: { $in: ['pending', 'approved'] },
    startAt: { $gt: now },
  };
  if (user.role !== 'admin') filter.requestedBy = user.id;
  const booking = await Booking.findOneAndUpdate(
    filter,
    { $set: { status: 'cancelled', cancelledAt: now } },
    { new: true, runValidators: true }
  );
  if (booking) return booking;
  const existing = await Booking.findById(id).lean();
  if (!existing || (user.role !== 'admin' && String(existing.requestedBy) !== user.id)) {
    throw new BookingError('Booking not found', 404);
  }
  throw new BookingError('Booking cannot be cancelled in its current state or after it has started', 409);
}
