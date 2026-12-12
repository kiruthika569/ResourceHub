import { describe, expect, it } from 'vitest';
import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';
import User from '../models/User.js';

describe('User model', () => {
  it('normalizes email and excludes password hashes by default', async () => {
    const user = new User({
      name: 'Student',
      email: '  STUDENT@EXAMPLE.EDU ',
      passwordHash: 'hashed-password',
      department: 'Engineering',
    });

    expect(user.email).toBe('student@example.edu');
    expect(User.schema.path('passwordHash').options.select).toBe(false);
    expect(user.role).toBe('student');
    await expect(user.validate()).resolves.toBeUndefined();
  });

  it('rejects unsupported roles and malformed email addresses', async () => {
    const user = new User({
      name: 'Student',
      email: 'not-an-email',
      passwordHash: 'hashed-password',
      role: 'guest',
      department: 'Engineering',
    });

    await expect(user.validate()).rejects.toMatchObject({
      errors: {
        email: expect.anything(),
        role: expect.anything(),
      },
    });
  });
});

describe('Resource model', () => {
  it('defaults bookingVersion to zero and rejects invalid capacity', async () => {
    const resource = new Resource({
      name: 'Lab A',
      type: 'lab',
      location: 'Building 1',
      capacity: 0,
    });

    expect(resource.bookingVersion).toBe(0);
    await expect(resource.validate()).rejects.toMatchObject({
      errors: { capacity: expect.anything() },
    });
  });
});

describe('Booking model', () => {
  const validBooking = {
    resourceId: '64b64c9f8c5a5a1234567890',
    requestedBy: '64b64c9f8c5a5a1234567891',
    startAt: new Date('2026-12-13T10:00:00Z'),
    endAt: new Date('2026-12-13T11:00:00Z'),
    purpose: 'Project meeting',
  };

  it('defaults status and validates an increasing time range', async () => {
    const booking = new Booking(validBooking);

    expect(booking.status).toBe('pending');
    await expect(booking.validate()).resolves.toBeUndefined();
  });

  it('rejects an endAt that is not later than startAt', async () => {
    const booking = new Booking({
      ...validBooking,
      endAt: validBooking.startAt,
    });

    await expect(booking.validate()).rejects.toMatchObject({
      errors: { endAt: expect.anything() },
    });
  });

  it('defines an index for resource, status, and booking times', () => {
    expect(Booking.schema.indexes()).toContainEqual([
      { resourceId: 1, status: 1, startAt: 1, endAt: 1 },
      {},
    ]);
  });
});
