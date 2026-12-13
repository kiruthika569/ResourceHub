import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';

const ACTIVE_BOOKING_STATUSES = ['pending', 'approved'];
const PAGE_SIZE_DEFAULT = 10;
const MAX_DEACTIVATION_ATTEMPTS = 3;
const MAX_COMMIT_ATTEMPTS = 3;

export class ResourceError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasErrorLabel(error, label) {
  return (
    error?.hasErrorLabel?.(label) ||
    error?.errorLabels?.includes(label)
  );
}

function isTransientTransactionError(error) {
  return hasErrorLabel(error, 'TransientTransactionError') || error?.code === 112;
}

function isUnknownCommitResult(error) {
  return hasErrorLabel(error, 'UnknownTransactionCommitResult');
}

async function commitWithRetry(session) {
  for (let attempt = 1; attempt <= MAX_COMMIT_ATTEMPTS; attempt += 1) {
    try {
      await session.commitTransaction();
      return;
    } catch (error) {
      if (!isUnknownCommitResult(error)) throw error;
      if (attempt === MAX_COMMIT_ATTEMPTS) {
        const commitError = new ResourceError(
          'Resource deactivation commit outcome is unknown; verify resource state before retrying',
          503
        );
        commitError.commitOutcomeUnknown = true;
        throw commitError;
      }
    }
  }
}

export async function listResources({ query, isAdmin }) {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || PAGE_SIZE_DEFAULT;
  const filter = {};

  if (!isAdmin) {
    filter.isActive = true;
  } else if (query.isActive !== undefined) {
    filter.isActive = query.isActive === true || query.isActive === 'true';
  }
  if (query.type) filter.type = query.type;
  if (query.minCapacity !== undefined) {
    filter.capacity = { $gte: Number(query.minCapacity) };
  }
  if (query.search?.trim()) {
    const search = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: search }, { location: search }];
  }

  const [resources, total] = await Promise.all([
    Resource.find(filter).sort({ name: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Resource.countDocuments(filter),
  ]);
  return {
    resources,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getResource(id, isAdmin) {
  const filter = isAdmin ? { _id: id } : { _id: id, isActive: true };
  const resource = await Resource.findOne(filter).lean();
  if (!resource) throw new ResourceError('Resource not found', 404);
  return resource;
}

export async function createResource(fields) {
  return Resource.create(fields);
}

export async function updateResource(id, fields) {
  const resource = await Resource.findOneAndUpdate(
    { _id: id },
    { $set: fields },
    { new: true, runValidators: true }
  );
  if (!resource) throw new ResourceError('Resource not found', 404);
  return resource;
}

export async function activateResource(id) {
  const resource = await Resource.findOneAndUpdate(
    { _id: id, isActive: false },
    { $set: { isActive: true }, $inc: { bookingVersion: 1 } },
    { new: true, runValidators: true }
  );
  if (resource) return resource;

  const existing = await Resource.findById(id).lean();
  if (!existing) throw new ResourceError('Resource not found', 404);
  throw new ResourceError('Resource is already active', 409);
}

export async function deactivateResource(id) {
  const session = await mongoose.startSession();
  try {
    for (let attempt = 1; attempt <= MAX_DEACTIVATION_ATTEMPTS; attempt += 1) {
      try {
        session.startTransaction();
        const resource = await Resource.findOneAndUpdate(
          { _id: id, isActive: true },
          { $inc: { bookingVersion: 1 } },
          { new: true, session }
        );
        let deactivated;
        if (!resource) {
          const existing = await Resource.findById(id).session(session).lean();
          if (!existing) throw new ResourceError('Resource not found', 404);
          deactivated = existing;
        } else {
          const activeBooking = await Booking.findOne({
            resourceId: id,
            status: { $in: ACTIVE_BOOKING_STATUSES },
            endAt: { $gt: new Date() },
          })
            .session(session)
            .lean();
          if (activeBooking) {
            throw new ResourceError(
              'Resource cannot be deactivated while it has pending or approved future bookings',
              409
            );
          }

          deactivated = await Resource.findOneAndUpdate(
            { _id: id, isActive: true, bookingVersion: resource.bookingVersion },
            { $set: { isActive: false } },
            { new: true, runValidators: true, session }
          );
          if (!deactivated) {
            throw new ResourceError(
              'Resource changed during deactivation; please retry',
              409
            );
          }
        }
        await commitWithRetry(session);
        return deactivated;
      } catch (error) {
        if (error.commitOutcomeUnknown) throw error;
        if (typeof session.inTransaction !== 'function' || session.inTransaction()) {
          await session.abortTransaction();
        }
        if (!isTransientTransactionError(error)) throw error;
        if (attempt === MAX_DEACTIVATION_ATTEMPTS) {
          throw new ResourceError(
            'Resource deactivation could not be completed due to concurrent updates; please retry',
            503
          );
        }
      }
    }
  } finally {
    await session.endSession();
  }
}
