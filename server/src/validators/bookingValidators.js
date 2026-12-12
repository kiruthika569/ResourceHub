import mongoose from 'mongoose';

const DATE_WITH_TIMEZONE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-](?:0\d|1\d|2[0-3]):[0-5]\d)$/i;

function isZonedTimestamp(value) {
  if (typeof value !== 'string') return false;
  const parts = DATE_WITH_TIMEZONE.exec(value);
  if (!parts) return false;
  const [, yearText, monthText, dayText, hourText, minuteText, secondText] = parts;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const monthLengths = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return (
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= monthLengths[month - 1] &&
    hour <= 23 &&
    minute <= 59 &&
    second <= 59 &&
    Number.isFinite(Date.parse(value))
  );
}

function validInterval(startAt, endAt, { future = true } = {}) {
  if (!isZonedTimestamp(startAt) || !isZonedTimestamp(endAt)) return false;
  const start = Date.parse(startAt);
  const end = Date.parse(endAt);
  return start < end && (!future || start > Date.now());
}

function errorsFor(req, allowedFields, { query = false } = {}) {
  const source = query ? req.query : req.body ?? (allowedFields.length === 0 ? {} : undefined);
  const errors = [];
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return [{ field: query ? 'query' : 'body', message: 'Must be an object' }];
  }
  for (const field of Object.keys(source)) {
    if (!allowedFields.includes(field)) {
      errors.push({ field, message: 'Unsupported field' });
    }
  }
  return errors;
}

function sendValidationErrors(req, res, errors) {
  if (errors.length) {
    return res.status(400).json({ message: 'Invalid request data', errors });
  }
  return null;
}

function validateId(req, res, next, name = 'id') {
  if (!mongoose.isObjectIdOrHexString(req.params[name])) {
    return res.status(400).json({
      message: 'Invalid request data',
      errors: [{ field: name, message: 'Must be a valid MongoDB ObjectId' }],
    });
  }
  return next();
}

export function bookingIdValidation(req, res, next) {
  return validateId(req, res, next);
}

export function availabilityValidation(req, res, next) {
  const errors = errorsFor(req, ['startAt', 'endAt'], { query: true });
  if (!isZonedTimestamp(req.query.startAt)) {
    errors.push({ field: 'startAt', message: 'Must include an explicit timezone' });
  }
  if (!isZonedTimestamp(req.query.endAt)) {
    errors.push({ field: 'endAt', message: 'Must include an explicit timezone' });
  }
  if (
    isZonedTimestamp(req.query.startAt) &&
    isZonedTimestamp(req.query.endAt) &&
    !validInterval(req.query.startAt, req.query.endAt)
  ) {
    errors.push({ field: 'endAt', message: 'Must be later than a future startAt' });
  }
  return sendValidationErrors(req, res, errors) || next();
}

export function createBookingValidation(req, res, next) {
  const errors = errorsFor(req, [
    'resourceId',
    'startAt',
    'endAt',
    'purpose',
    'attendeeCount',
  ]);
  if (!mongoose.isObjectIdOrHexString(req.body?.resourceId)) {
    errors.push({ field: 'resourceId', message: 'Must be a valid MongoDB ObjectId' });
  }
  if (!isZonedTimestamp(req.body?.startAt)) {
    errors.push({ field: 'startAt', message: 'Must include an explicit timezone' });
  }
  if (!isZonedTimestamp(req.body?.endAt)) {
    errors.push({ field: 'endAt', message: 'Must include an explicit timezone' });
  }
  if (
    isZonedTimestamp(req.body?.startAt) &&
    isZonedTimestamp(req.body?.endAt) &&
    !validInterval(req.body.startAt, req.body.endAt)
  ) {
    errors.push({ field: 'endAt', message: 'Must be later than a future startAt' });
  }
  if (typeof req.body?.purpose !== 'string' || !req.body.purpose.trim()) {
    errors.push({ field: 'purpose', message: 'Purpose is required' });
  }
  if (
    req.body?.attendeeCount !== undefined &&
    (!Number.isInteger(req.body.attendeeCount) || req.body.attendeeCount < 1)
  ) {
    errors.push({ field: 'attendeeCount', message: 'Must be a positive integer' });
  }
  return sendValidationErrors(req, res, errors) || next();
}

export function bookingListValidation(req, res, next) {
  const errors = errorsFor(
    req,
    ['status', 'resourceId', 'from', 'to', 'page', 'limit'],
    { query: true }
  );
  const { status, resourceId, from, to, page, limit } = req.query;
  if (status !== undefined && !['pending', 'approved', 'rejected', 'cancelled'].includes(status)) {
    errors.push({ field: 'status', message: 'Unsupported booking status' });
  }
  if (resourceId !== undefined && !mongoose.isObjectIdOrHexString(resourceId)) {
    errors.push({ field: 'resourceId', message: 'Must be a valid MongoDB ObjectId' });
  }
  if (from !== undefined && !isZonedTimestamp(from)) {
    errors.push({ field: 'from', message: 'Must include an explicit timezone' });
  }
  if (to !== undefined && !isZonedTimestamp(to)) {
    errors.push({ field: 'to', message: 'Must include an explicit timezone' });
  }
  if (from && to && Date.parse(from) >= Date.parse(to)) {
    errors.push({ field: 'to', message: 'Must be later than from' });
  }
  for (const [field, value, max] of [
    ['page', page, Number.MAX_SAFE_INTEGER],
    ['limit', limit, 100],
  ]) {
    if (value !== undefined && (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > max)) {
      errors.push({ field, message: `Must be an integer between 1 and ${max}` });
    }
  }
  return sendValidationErrors(req, res, errors) || next();
}

export function decisionValidation(req, res, next) {
  const errors = errorsFor(req, ['decision', 'rejectionReason']);
  if (!['approve', 'reject'].includes(req.body?.decision)) {
    errors.push({ field: 'decision', message: 'Must be approve or reject' });
  }
  if (req.body?.rejectionReason !== undefined && typeof req.body.rejectionReason !== 'string') {
    errors.push({ field: 'rejectionReason', message: 'Must be a string' });
  }
  if (req.body?.decision === 'reject' && !req.body?.rejectionReason?.trim()) {
    errors.push({ field: 'rejectionReason', message: 'A reason is required to reject a booking' });
  }
  if (req.body?.decision === 'approve' && req.body?.rejectionReason !== undefined) {
    errors.push({ field: 'rejectionReason', message: 'Not allowed when approving a booking' });
  }
  return sendValidationErrors(req, res, errors) || next();
}

export function emptyBodyValidation(req, res, next) {
  const errors = errorsFor(req, []);
  return sendValidationErrors(req, res, errors) || next();
}
