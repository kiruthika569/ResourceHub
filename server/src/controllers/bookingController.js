import {
  BookingError,
  cancelBooking,
  checkAvailability,
  createBooking,
  decideBooking,
  getBooking,
  listAllBookings,
  listMyBookings,
} from '../services/bookingService.js';

function handleError(error, req, res, next) {
  if (error instanceof BookingError) {
    return res.status(error.status).json({ message: error.message });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: 'Invalid booking data' });
  }
  return next(error);
}

export async function availability(req, res, next) {
  try {
    const result = await checkAvailability(
      req.params.id,
      new Date(req.query.startAt),
      new Date(req.query.endAt)
    );
    return res.status(200).json({
      resource: {
        id: result.resource._id,
        name: result.resource.name,
      },
      available: result.available,
    });
  } catch (error) {
    return handleError(error, req, res, next);
  }
}

export async function create(req, res, next) {
  try {
    const booking = await createBooking({
      ...req.body,
      requestedBy: req.user.id,
      startAt: new Date(req.body.startAt),
      endAt: new Date(req.body.endAt),
    });
    return res.status(201).json({ booking });
  } catch (error) {
    return handleError(error, req, res, next);
  }
}

export async function mine(req, res, next) {
  try {
    const result = await listMyBookings(req.user.id, req.query);
    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, req, res, next);
  }
}

export async function list(req, res, next) {
  try {
    const result = await listAllBookings(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, req, res, next);
  }
}

export async function getById(req, res, next) {
  try {
    const booking = await getBooking(req.params.id, req.user);
    return res.status(200).json({ booking });
  } catch (error) {
    return handleError(error, req, res, next);
  }
}

export async function decision(req, res, next) {
  try {
    const booking = await decideBooking(req.params.id, req.body, req.user.id);
    return res.status(200).json({ booking });
  } catch (error) {
    return handleError(error, req, res, next);
  }
}

export async function cancel(req, res, next) {
  try {
    const booking = await cancelBooking(req.params.id, req.user);
    return res.status(200).json({ booking });
  } catch (error) {
    return handleError(error, req, res, next);
  }
}
