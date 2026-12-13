import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/User.js', () => ({
  default: { findById: vi.fn() },
}));
vi.mock('../models/Resource.js', () => ({
  default: {
    find: vi.fn(),
    countDocuments: vi.fn(),
    findOne: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
}));
vi.mock('../models/Booking.js', () => ({
  default: { findOne: vi.fn() },
}));

import app from '../app.js';
import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';
import User from '../models/User.js';
import { createAuthToken } from '../services/authService.js';

const secret = 'resource-test-secret-long-enough-for-jwt-signing';
const validId = '64b64c9f8c5a5a1234567890';
const student = {
  _id: { toString: () => 'user-123' },
  name: 'Student',
  email: 'student@example.edu',
  role: 'student',
  department: 'Engineering',
  isActive: true,
};
const admin = { ...student, role: 'admin' };
admin._id = { toString: () => 'admin-123' };
const resource = {
  _id: validId,
  name: 'Computer Lab A',
  type: 'lab',
  location: 'North Building',
  capacity: 30,
  description: '',
  isActive: true,
  bookingVersion: 0,
};

function listQuery(rows = [resource]) {
  const query = {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(rows),
  };
  Resource.find.mockReturnValue(query);
  Resource.countDocuments.mockResolvedValue(rows.length);
  return query;
}

function findOneQuery(value) {
  const query = { lean: vi.fn().mockResolvedValue(value) };
  Resource.findOne.mockReturnValue(query);
  return query;
}

function tokenFor(user = student) {
  return createAuthToken(user);
}

function transactionSession(overrides = {}) {
  let inTransaction = false;
  return {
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
    ...overrides,
  };
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  process.env.JWT_SECRET = secret;
  User.findById.mockImplementation(async (id) => (id === 'admin-123' ? admin : student));
});

describe('resource discovery and authorization', () => {
  it('requires authentication to list resources and restricts writes to admins', async () => {
    const unauthenticated = await request(app).post('/api/resources').send({});
    const token = tokenFor(student);
    User.findById.mockResolvedValue(student);
    const forbidden = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'New Lab',
        type: 'lab',
        location: 'West Building',
        capacity: 20,
      });

    expect(unauthenticated.status).toBe(401);
    expect(forbidden.status).toBe(403);
    expect(Resource.create).not.toHaveBeenCalled();
  });

  it('lists active resources for students with search, filters, and pagination', async () => {
    const query = listQuery();
    const response = await request(app)
      .get('/api/resources?search=Lab.*&type=lab&minCapacity=20&page=2&limit=5')
      .set('Authorization', `Bearer ${tokenFor(student)}`);

    expect(response.status).toBe(200);
    expect(response.body.resources).toEqual([resource]);
    expect(response.body.pagination).toMatchObject({ page: 2, limit: 5, total: 1 });
    expect(Resource.find).toHaveBeenCalledWith(
      expect.objectContaining({
        isActive: true,
        type: 'lab',
        capacity: { $gte: 20 },
        $or: [
          { name: expect.any(RegExp) },
          { location: expect.any(RegExp) },
        ],
      })
    );
    expect(query.skip).toHaveBeenCalledWith(5);
    expect(query.limit).toHaveBeenCalledWith(5);
    expect(Resource.find.mock.calls[0][0].$or[0].name.source).toBe('Lab\\.\\*');
  });

  it('allows admins to filter inactive resources but prevents students from doing so', async () => {
    listQuery([]);
    await request(app)
      .get('/api/resources')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);
    expect(Resource.find.mock.calls[0][0]).not.toHaveProperty('isActive');

    Resource.find.mockClear();
    listQuery([]);
    const adminResponse = await request(app)
      .get('/api/resources?isActive=false')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);
    const studentResponse = await request(app)
      .get('/api/resources?isActive=false')
      .set('Authorization', `Bearer ${tokenFor(student)}`);

    expect(adminResponse.status).toBe(200);
    expect(Resource.find.mock.calls[0][0].isActive).toBe(false);
    expect(studentResponse.status).toBe(403);
  });

  it('retrieves active resource details and hides inactive resources from regular users', async () => {
    findOneQuery(resource);
    const found = await request(app)
      .get(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(student)}`);
    expect(found.status).toBe(200);
    expect(Resource.findOne).toHaveBeenLastCalledWith({ _id: validId, isActive: true });

    findOneQuery(null);
    const missing = await request(app)
      .get(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(student)}`);
    expect(missing.status).toBe(404);
  });

  it('validates resource IDs and query parameters', async () => {
    const invalidId = await request(app)
      .get('/api/resources/not-an-id')
      .set('Authorization', `Bearer ${tokenFor(student)}`);
    const invalidQuery = await request(app)
      .get('/api/resources?limit=1000')
      .set('Authorization', `Bearer ${tokenFor(student)}`);

    expect(invalidId.status).toBe(400);
    expect(invalidQuery.status).toBe(400);
    expect(Resource.findOne).not.toHaveBeenCalled();
  });
});

describe('admin resource management', () => {
  it('reactivates an inactive resource atomically without replacing its details or booking history', async () => {
    const inactiveResource = {
      ...resource,
      isActive: false,
      bookingVersion: 4,
      description: 'Existing resource details',
    };
    const reactivated = { ...inactiveResource, isActive: true, bookingVersion: 5 };
    Resource.findOneAndUpdate.mockResolvedValue(reactivated);
    const response = await request(app)
      .patch(`/api/resources/${validId}/activate`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ resource: reactivated });
    expect(Resource.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: validId, isActive: false },
      { $set: { isActive: true }, $inc: { bookingVersion: 1 } },
      { new: true, runValidators: true }
    );
    expect(Booking.findOne).not.toHaveBeenCalled();
  });

  it('requires an administrator and validates activation resource IDs', async () => {
    const unauthenticated = await request(app).patch(`/api/resources/${validId}/activate`);
    const forbiddenStudent = await request(app)
      .patch(`/api/resources/${validId}/activate`)
      .set('Authorization', `Bearer ${tokenFor(student)}`);
    const faculty = { ...student, role: 'faculty' };
    User.findById.mockResolvedValue(faculty);
    const forbiddenFaculty = await request(app)
      .patch(`/api/resources/${validId}/activate`)
      .set('Authorization', `Bearer ${tokenFor(faculty)}`);
    User.findById.mockResolvedValue(admin);
    const invalidId = await request(app)
      .patch('/api/resources/not-an-id/activate')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(unauthenticated.status).toBe(401);
    expect(forbiddenStudent.status).toBe(403);
    expect(forbiddenFaculty.status).toBe(403);
    expect(invalidId.status).toBe(400);
    expect(Resource.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('returns 404 for a missing resource and 409 for an already active resource', async () => {
    const missingQuery = { lean: vi.fn().mockResolvedValue(null) };
    Resource.findOneAndUpdate.mockResolvedValueOnce(null);
    Resource.findById.mockReturnValueOnce(missingQuery);
    const missing = await request(app)
      .patch(`/api/resources/${validId}/activate`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    const activeQuery = { lean: vi.fn().mockResolvedValue(resource) };
    Resource.findOneAndUpdate.mockResolvedValueOnce(null);
    Resource.findById.mockReturnValueOnce(activeQuery);
    const alreadyActive = await request(app)
      .patch(`/api/resources/${validId}/activate`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(missing.status).toBe(404);
    expect(alreadyActive.status).toBe(409);
    expect(alreadyActive.body.message).toMatch(/already active/i);
  });

  it('allows only one concurrent activation to change an inactive resource', async () => {
    const inactiveResource = { ...resource, isActive: false, bookingVersion: 2 };
    const reactivated = { ...inactiveResource, isActive: true, bookingVersion: 3 };
    Resource.findOneAndUpdate
      .mockResolvedValueOnce(reactivated)
      .mockResolvedValueOnce(null);
    Resource.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue(reactivated),
    });
    const token = tokenFor(admin);

    const [first, second] = await Promise.all([
      request(app).patch(`/api/resources/${validId}/activate`).set('Authorization', `Bearer ${token}`),
      request(app).patch(`/api/resources/${validId}/activate`).set('Authorization', `Bearer ${token}`),
    ]);

    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect(Resource.findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(Resource.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: validId, isActive: false },
      { $set: { isActive: true }, $inc: { bookingVersion: 1 } },
      { new: true, runValidators: true }
    );
  });

  it('creates valid resources and rejects invalid data or protected fields', async () => {
    Resource.create.mockResolvedValue(resource);
    const created = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({
        name: 'Computer Lab A',
        type: 'lab',
        location: 'North Building',
        capacity: 30,
      });
    const invalid = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({
        name: 'Invalid',
        type: 'unsupported',
        location: 'Somewhere',
        capacity: 0,
      });
    const protectedField = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({
        name: 'Attempt',
        type: 'lab',
        location: 'Somewhere',
        capacity: 10,
        bookingVersion: 99,
      });

    expect(created.status).toBe(201);
    expect(Resource.create).toHaveBeenCalledWith({
      name: 'Computer Lab A',
      type: 'lab',
      location: 'North Building',
      capacity: 30,
    });
    expect(invalid.status).toBe(400);
    expect(protectedField.status).toBe(400);
    expect(Resource.create).toHaveBeenCalledTimes(1);
  });

  it('updates allowed resource fields and rejects protected-field changes', async () => {
    Resource.findOneAndUpdate.mockResolvedValue({ ...resource, capacity: 40 });
    const updated = await request(app)
      .patch(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ capacity: 40 });
    const forbiddenField = await request(app)
      .patch(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ isActive: false });

    expect(updated.status).toBe(200);
    expect(Resource.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: validId },
      { $set: { capacity: 40 } },
      { new: true, runValidators: true }
    );
    expect(forbiddenField.status).toBe(400);
    expect(Resource.findOneAndUpdate).toHaveBeenCalledTimes(1);
  });

  it('returns 404 when updating a missing resource', async () => {
    Resource.findOneAndUpdate.mockResolvedValue(null);
    const response = await request(app)
      .patch(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ name: 'Renamed' });

    expect(response.status).toBe(404);
  });

  it('soft-deactivates resources transactionally and blocks active bookings', async () => {
    const session = {
      startTransaction: vi.fn(),
      commitTransaction: vi.fn().mockResolvedValue(undefined),
      abortTransaction: vi.fn().mockResolvedValue(undefined),
      endSession: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    Resource.findOneAndUpdate
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1 })
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1, isActive: false });
    const noActiveBookingQuery = {
      session: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    };
    Booking.findOne.mockReturnValue(noActiveBookingQuery);

    const deactivated = await request(app)
      .delete(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(deactivated.status).toBe(200);
    expect(deactivated.body.resource.isActive).toBe(false);
    expect(Resource.findOneAndUpdate).toHaveBeenLastCalledWith(
      { _id: validId, isActive: true, bookingVersion: 1 },
      { $set: { isActive: false } },
      { new: true, runValidators: true, session }
    );
    expect(session.commitTransaction).toHaveBeenCalledOnce();

    session.commitTransaction.mockClear();
    session.abortTransaction.mockClear();
    Resource.findOneAndUpdate.mockReset();
    Resource.findOneAndUpdate.mockResolvedValueOnce({ ...resource, bookingVersion: 2 });
    Booking.findOne.mockReturnValue({
      session: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({ status: 'pending' }),
    });
    const blocked = await request(app)
      .delete(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(blocked.status).toBe(409);
    expect(session.commitTransaction).not.toHaveBeenCalled();
    expect(session.abortTransaction).toHaveBeenCalledOnce();
    expect(Resource.findOneAndUpdate).toHaveBeenCalledTimes(1);
  });

  it('does not report successful deactivation when its bookingVersion update loses a race', async () => {
    const session = {
      startTransaction: vi.fn(),
      commitTransaction: vi.fn().mockResolvedValue(undefined),
      abortTransaction: vi.fn().mockResolvedValue(undefined),
      endSession: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    Resource.findOneAndUpdate
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1 })
      .mockResolvedValueOnce(null);
    Booking.findOne.mockReturnValue({
      session: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    });

    const response = await request(app)
      .delete(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/changed during deactivation/i);
    expect(session.commitTransaction).not.toHaveBeenCalled();
    expect(session.abortTransaction).toHaveBeenCalledOnce();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('retries a transient deactivation write conflict and rechecks booking state', async () => {
    const transient = Object.assign(new Error('write conflict'), {
      errorLabels: ['TransientTransactionError'],
    });
    const session = transactionSession();
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    Resource.findOneAndUpdate
      .mockRejectedValueOnce(transient)
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1 })
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1, isActive: false });
    Booking.findOne.mockReturnValue({
      session: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    });

    const response = await request(app)
      .delete(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(200);
    expect(session.startTransaction).toHaveBeenCalledTimes(2);
    expect(Resource.findOneAndUpdate).toHaveBeenCalledTimes(3);
    expect(Booking.findOne).toHaveBeenCalledOnce();
    expect(session.abortTransaction).toHaveBeenCalledOnce();
    expect(session.commitTransaction).toHaveBeenCalledOnce();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('returns 409 when a booking appears before the retried deactivation check', async () => {
    const transient = Object.assign(new Error('write conflict'), {
      errorLabels: ['TransientTransactionError'],
    });
    const session = transactionSession();
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    Resource.findOneAndUpdate
      .mockRejectedValueOnce(transient)
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1 });
    Booking.findOne.mockReturnValue({
      session: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({ status: 'pending' }),
    });

    const response = await request(app)
      .delete(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/pending or approved future bookings/i);
    expect(session.startTransaction).toHaveBeenCalledTimes(2);
    expect(Booking.findOne).toHaveBeenCalledOnce();
    expect(Resource.findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(session.abortTransaction).toHaveBeenCalledTimes(2);
    expect(session.commitTransaction).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('returns a controlled 503 after transient deactivation retries are exhausted', async () => {
    const transient = Object.assign(new Error('write conflict'), {
      errorLabels: ['TransientTransactionError'],
    });
    const session = transactionSession();
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    Resource.findOneAndUpdate.mockRejectedValue(transient);

    const response = await request(app)
      .delete(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(503);
    expect(response.body.message).toMatch(/concurrent updates/i);
    expect(session.startTransaction).toHaveBeenCalledTimes(3);
    expect(Resource.findOneAndUpdate).toHaveBeenCalledTimes(3);
    expect(session.abortTransaction).toHaveBeenCalledTimes(3);
    expect(session.commitTransaction).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('preserves non-transient database errors as generic server errors', async () => {
    const databaseError = new Error('database unavailable');
    const session = transactionSession();
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    Resource.findOneAndUpdate.mockRejectedValue(databaseError);

    const response = await request(app)
      .delete(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ message: 'Internal server error' });
    expect(session.startTransaction).toHaveBeenCalledOnce();
    expect(session.abortTransaction).toHaveBeenCalledOnce();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('retries an ambiguous commit on the same transaction without replaying writes', async () => {
    const unknownCommit = Object.assign(new Error('unknown commit result'), {
      errorLabels: ['UnknownTransactionCommitResult'],
    });
    const session = transactionSession({
      commitTransaction: vi.fn()
        .mockRejectedValueOnce(unknownCommit)
        .mockImplementationOnce(async () => {}),
    });
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    Resource.findOneAndUpdate
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1 })
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1, isActive: false });
    Booking.findOne.mockReturnValue({
      session: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    });

    const response = await request(app)
      .delete(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(200);
    expect(session.startTransaction).toHaveBeenCalledOnce();
    expect(Resource.findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(session.commitTransaction).toHaveBeenCalledTimes(2);
    expect(session.abortTransaction).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('returns controlled 503 for exhausted ambiguous commits without retrying the transaction body', async () => {
    const unknownCommit = Object.assign(new Error('unknown commit result'), {
      errorLabels: ['UnknownTransactionCommitResult'],
    });
    const session = transactionSession({
      commitTransaction: vi.fn().mockRejectedValue(unknownCommit),
    });
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    Resource.findOneAndUpdate
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1 })
      .mockResolvedValueOnce({ ...resource, bookingVersion: 1, isActive: false });
    Booking.findOne.mockReturnValue({
      session: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    });

    const response = await request(app)
      .delete(`/api/resources/${validId}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(503);
    expect(response.body.message).toMatch(/commit outcome is unknown/i);
    expect(session.startTransaction).toHaveBeenCalledOnce();
    expect(Resource.findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(session.commitTransaction).toHaveBeenCalledTimes(3);
    expect(session.abortTransaction).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('does not expose inactive resource status filtering to student or faculty roles', async () => {
    const faculty = { ...student, role: 'faculty' };
    User.findById.mockResolvedValue(faculty);
    const response = await request(app)
      .get('/api/resources?isActive=true')
      .set('Authorization', `Bearer ${tokenFor(faculty)}`);

    expect(response.status).toBe(403);
  });
});
