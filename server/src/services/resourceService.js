import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';

const ACTIVE_BOOKING_STATUSES = ['pending', 'approved'];
const PAGE_SIZE_DEFAULT = 10;

export class ResourceError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

export async function deactivateResource(id) {
  const session = await mongoose.startSession();
  let deactivated;
  try {
    session.startTransaction();
    const resource = await Resource.findOneAndUpdate(
      { _id: id, isActive: true },
      { $inc: { bookingVersion: 1 } },
      { new: true, session }
    );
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
    }
    await session.commitTransaction();
    return deactivated;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
}
