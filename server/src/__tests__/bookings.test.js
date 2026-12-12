import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/User.js', () => ({
  default: { findById: vi.fn() },
}));
vi.mock('../models/Resource.js', () => ({
  default: {
    findOne: vi.fn(),
    findById: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
}));
vi.mock('../models/Booking.js', () => ({
  default: {
    findOne: vi.fn(),
    findById: vi.fn(),
    findOneAndUpdate: vi.fn(),
    create: vi.fn(),
    find: vi.fn(),
    countDocuments: vi.fn(),
  },
}));

import app from '../app.js';
import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';
import User from '../models/User.js';
import { createAuthToken } from '../services/authService.js';

const secret = 'booking-test-secret-long-enough-for-jwt-signing';
const resourceId = '64b64c9f8c5a5a1234567890';
const bookingId = '64b64c9f8c5a5a1234567892';
const student = {
  _id: { toString: () => '64b64c9f8c5a5a1234567891' },
  name: 'Student',
  email: 'student@example.edu',
  role: 'student',
  department: 'Engineering',
  isActive: true,
};
const admin = { ...student, _id: { toString: () => '64b64c9f8c5a5a1234567893' }, role: 'admin' };
const resource = {
  _id: resourceId,
  name: 'Lab A',
  capacity: 30,
  isActive: true,
  bookingVersion: 1,
};
const reversedInterval = futureInterval();

function futureInterval(offsetMinutes = 60) {
  const start = new Date(Date.now() + offsetMinutes * 60_000);
  const end = new Date(start.getTime() + 60 * 60_000);
  return { startAt: start.toISOString(), endAt: end.toISOString() };
}

function validInput(overrides = {}) {
  return {
    resourceId,
    ...futureInterval(),
    purpose: '  Project meeting  ',
    attendeeCount: 12,
    ...overrides,
  };
}

function tokenFor(user = student) {
  return createAuthToken(user);
}

function query(value) {
  return {
    session: vi.fn().mockReturnThis(),
    populate: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(value),
  };
}

let session;

beforeEach(() => {
  vi.clearAllMocks();
  process.env.JWT_SECRET = secret;
  User.findById.mockImplementation(async (id) =>
    id === admin._id.toString() ? admin : student
  );
  Resource.findOneAndUpdate.mockResolvedValue(resource);
  Resource.findById.mockReturnValue(query(resource));
  Booking.findOne.mockReturnValue(query(null));
  Booking.create.mockResolvedValue([{ _id: bookingId, status: 'pending' }]);

  let inTransaction = false;
  session = {
    startTransaction: vi.fn(() => {
      inTransaction = true;
    }),
    commitTransaction: vi.fn(async () => {
      inTransaction = false;
    }),
    abortTransaction: vi.fn(async () => {
      inTransaction = false;
    }),
    inTransaction: vi.fn(() => inTransaction),
    endSession: vi.fn(),
  };
  vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
});

describe('booking creation and availability', () => {
  it('creates a pending booking in a transaction and derives its owner from authentication', async () => {
    const body = validInput();
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokenFor()}`)
      .send(body);

    expect(response.status).toBe(201);
    expect(response.body.booking.status).toBe('pending');
    expect(Resource.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: resourceId, isActive: true },
      { $inc: { bookingVersion: 1 } },
      { new: true, session }
    );
    expect(Booking.create).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          resourceId,
          requestedBy: student._id.toString(),
          startAt: new Date(body.startAt),
          endAt: new Date(body.endAt),
          purpose: 'Project meeting',
          attendeeCount: 12,
        }),
      ],
      { session }
    );
    expect(session.commitTransaction).toHaveBeenCalledOnce();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it.each([
    ['invalid resource ID', { resourceId: 'not-an-id' }],
    ['timezone-less start', { startAt: '2035-01-01T10:00:00' }],
    ['past booking', { startAt: '2000-01-01T10:00:00Z', endAt: '2000-01-01T11:00:00Z' }],
    [
      'non-increasing interval',
      { startAt: reversedInterval.endAt, endAt: reversedInterval.startAt },
    ],
    ['malformed calendar date', { startAt: '2035-02-30T10:00:00Z' }],
    ['invalid attendee count', { attendeeCount: 2.5 }],
    ['protected owner field', { requestedBy: '64b64c9f8c5a5a1234567893' }],
    ['protected initial status', { status: 'approved' }],
  ])('rejects %s before database operations', async (_label, fields) => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokenFor()}`)
      .send(validInput(fields));

    expect(response.status).toBe(400);
    expect(Resource.findOneAndUpdate).not.toHaveBeenCalled();
    expect(Booking.create).not.toHaveBeenCalled();
  });

  it('requires authentication and disallows admin booking creation', async () => {
    const missing = await request(app).post('/api/bookings').send(validInput());
    const adminResponse = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send(validInput());

    expect(missing.status).toBe(401);
    expect(adminResponse.status).toBe(403);
    expect(Booking.create).not.toHaveBeenCalled();
  });

  it('rejects inactive/missing resources and attendee counts above capacity', async () => {
    Resource.findOneAndUpdate.mockResolvedValueOnce(null);
    Resource.findById.mockReturnValueOnce(query(null));
    const missing = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokenFor()}`)
      .send(validInput());
    expect(missing.status).toBe(404);

    Resource.findOneAndUpdate.mockResolvedValueOnce({ ...resource, capacity: 5 });
    const tooMany = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokenFor()}`)
      .send(validInput({ attendeeCount: 6 }));
    expect(tooMany.status).toBe(400);
    expect(Booking.create).not.toHaveBeenCalled();
  });

  it('rechecks overlapping pending and approved slots inside the transaction and rolls back conflicts', async () => {
    Booking.findOne.mockReturnValueOnce(query({ status: 'pending' }));
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokenFor()}`)
      .send(validInput());

    expect(response.status).toBe(409);
    expect(Booking.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        resourceId,
        status: { $in: ['pending', 'approved'] },
        startAt: { $lt: expect.any(Date) },
        endAt: { $gt: expect.any(Date) },
      })
    );
    expect(Booking.findOne.mock.results[0].value.session).toHaveBeenCalledWith(session);
    expect(session.abortTransaction).toHaveBeenCalledOnce();
    expect(session.commitTransaction).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
    expect(Booking.create).not.toHaveBeenCalled();
  });

  it('retries transient transaction failures a bounded number of times', async () => {
    const transient = Object.assign(new Error('write conflict'), {
      errorLabels: ['TransientTransactionError'],
    });
    Resource.findOneAndUpdate.mockRejectedValueOnce(transient).mockResolvedValueOnce(resource);
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${tokenFor()}`)
      .send(validInput());

    expect(response.status).toBe(201);
    expect(session.startTransaction).toHaveBeenCalledTimes(2);
    expect(session.abortTransaction).toHaveBeenCalledOnce();
    expect(session.commitTransaction).toHaveBeenCalledOnce();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('uses advisory availability checks and allows adjacent intervals', async () => {
    Resource.findOne.mockReturnValue(query(resource));
    Booking.findOne.mockReturnValue(query(null));
    const interval = futureInterval();
    const response = await request(app)
      .get(`/api/resources/${resourceId}/availability`)
      .query(interval)
      .set('Authorization', `Bearer ${tokenFor()}`);

    expect(response.status).toBe(200);
    expect(response.body.available).toBe(true);
    expect(Booking.findOne).toHaveBeenCalledWith({
      resourceId,
      status: { $in: ['pending', 'approved'] },
      startAt: { $lt: new Date(interval.endAt) },
      endAt: { $gt: new Date(interval.startAt) },
    });
    expect(mongoose.startSession).not.toHaveBeenCalled();
  });
});

describe('booking authorization and lifecycle', () => {
  it('hides another user booking detail and restricts administrative lists', async () => {
    const record = {
      _id: bookingId,
      requestedBy: '64b64c9f8c5a5a1234567893',
    };
    Booking.findById.mockReturnValue(query(record));
    const hidden = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${tokenFor()}`);
    const forbiddenList = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${tokenFor()}`);

    expect(hidden.status).toBe(404);
    expect(forbiddenList.status).toBe(403);
    expect(Booking.find).not.toHaveBeenCalled();
  });

  it('allows admins to approve pending bookings with an atomic conditional update', async () => {
    Booking.findOneAndUpdate.mockResolvedValue({ _id: bookingId, status: 'approved' });
    const response = await request(app)
      .patch(`/api/bookings/${bookingId}/decision`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ decision: 'approve' });

    expect(response.status).toBe(200);
    expect(Booking.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: bookingId, status: 'pending', startAt: { $gt: expect.any(Date) } },
      {
        $set: {
          status: 'approved',
          reviewedBy: admin._id.toString(),
          reviewedAt: expect.any(Date),
        },
      },
      { new: true, runValidators: true }
    );
  });

  it('requires rejection reason and prevents non-admin decisions', async () => {
    const noReason = await request(app)
      .patch(`/api/bookings/${bookingId}/decision`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ decision: 'reject' });
    const forbidden = await request(app)
      .patch(`/api/bookings/${bookingId}/decision`)
      .set('Authorization', `Bearer ${tokenFor()}`)
      .send({ decision: 'reject', rejectionReason: 'Unavailable' });

    expect(noReason.status).toBe(400);
    expect(forbidden.status).toBe(403);
    expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('records rejection reason and reviewer metadata', async () => {
    Booking.findOneAndUpdate.mockResolvedValue({ _id: bookingId, status: 'rejected' });
    const response = await request(app)
      .patch(`/api/bookings/${bookingId}/decision`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ decision: 'reject', rejectionReason: '  Room unavailable  ' });

    expect(response.status).toBe(200);
    expect(Booking.findOneAndUpdate.mock.calls[0][1].$set).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Room unavailable',
      reviewedBy: admin._id.toString(),
      reviewedAt: expect.any(Date),
    });
  });

  it('returns conflict for repeated decisions and enforces owner-only cancellation', async () => {
    Booking.findOneAndUpdate.mockResolvedValue(null);
    Booking.findById.mockReturnValue(query({ status: 'approved', requestedBy: student._id.toString() }));
    const repeatedDecision = await request(app)
      .patch(`/api/bookings/${bookingId}/decision`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ decision: 'approve' });
    const cancellation = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${tokenFor()}`);

    expect(repeatedDecision.status).toBe(409);
    expect(cancellation.status).toBe(409);
    expect(Booking.findOneAndUpdate).toHaveBeenLastCalledWith(
      {
        _id: bookingId,
        status: { $in: ['pending', 'approved'] },
        startAt: { $gt: expect.any(Date) },
        requestedBy: student._id.toString(),
      },
      { $set: { status: 'cancelled', cancelledAt: expect.any(Date) } },
      { new: true, runValidators: true }
    );
  });

  it('returns 404 when cancelling another user booking', async () => {
    Booking.findOneAndUpdate.mockResolvedValue(null);
    Booking.findById.mockReturnValue(query({
      status: 'pending',
      requestedBy: '64b64c9f8c5a5a1234567893',
    }));
    const response = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${tokenFor()}`);

    expect(response.status).toBe(404);
  });
});
