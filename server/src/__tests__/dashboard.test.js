import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/User.js', () => ({
  default: { findById: vi.fn() },
}));
vi.mock('../models/Resource.js', () => ({
  default: { countDocuments: vi.fn() },
}));
vi.mock('../models/Booking.js', () => ({
  default: { countDocuments: vi.fn() },
}));

import app from '../app.js';
import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';
import User from '../models/User.js';
import { createAuthToken } from '../services/authService.js';

const secret = 'dashboard-test-secret-long-enough-for-jwt-signing';
const student = {
  _id: { toString: () => '64b64c9f8c5a5a1234567891' },
  name: 'Student',
  email: 'student@example.edu',
  role: 'student',
  department: 'Engineering',
  isActive: true,
};
const faculty = { ...student, role: 'faculty', _id: { toString: () => '64b64c9f8c5a5a1234567892' } };
const admin = { ...student, role: 'admin', _id: { toString: () => '64b64c9f8c5a5a1234567893' } };

function tokenFor(user) {
  return createAuthToken(user);
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.JWT_SECRET = secret;
  User.findById.mockImplementation(async (id) => {
    if (id === admin._id.toString()) return admin;
    if (id === faculty._id.toString()) return faculty;
    return student;
  });
});

describe('role-specific dashboard statistics', () => {
  it.each([
    ['student', student],
    ['faculty', faculty],
  ])('returns private %s booking counts only for the authenticated user', async (_role, user) => {
    const counts = { pending: 2, approved: 3, rejected: 1, cancelled: 4 };
    Booking.countDocuments.mockImplementation(async (filter) =>
      filter.startAt ? 2 : filter.status ? counts[filter.status] : 0
    );
    const response = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    expect(response.status).toBe(200);
    expect(response.body.dashboard).toEqual({
      totalBookings: 10,
      pendingBookings: 2,
      approvedBookings: 3,
      rejectedBookings: 1,
      cancelledBookings: 4,
      upcomingApprovedBookings: 2,
    });
    expect(Booking.countDocuments).toHaveBeenCalledWith(
      expect.objectContaining({ requestedBy: user._id.toString() })
    );
    expect(Resource.countDocuments).not.toHaveBeenCalled();
    expect(response.body.dashboard).not.toHaveProperty('totalResources');
    expect(response.body).not.toHaveProperty('token');
  });

  it('returns resource and booking totals only to admins', async () => {
    Resource.countDocuments.mockImplementation(async (filter) =>
      filter.isActive ? 7 : 9
    );
    Booking.countDocuments.mockImplementation(async (filter) =>
      filter.status ? { pending: 2, approved: 3, rejected: 1, cancelled: 4 }[filter.status] : 10
    );
    const response = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(200);
    expect(response.body.dashboard).toEqual({
      totalResources: 9,
      activeResources: 7,
      totalBookings: 10,
      pendingBookings: 2,
      approvedBookings: 3,
      rejectedBookings: 1,
      cancelledBookings: 4,
    });
    expect(Booking.countDocuments).not.toHaveBeenCalledWith(
      expect.objectContaining({ requestedBy: admin._id.toString() })
    );
  });

  it('requires authentication and never queries dashboard statistics when unauthorized', async () => {
    const response = await request(app).get('/api/dashboard');

    expect(response.status).toBe(401);
    expect(Booking.countDocuments).not.toHaveBeenCalled();
    expect(Resource.countDocuments).not.toHaveBeenCalled();
  });
});
