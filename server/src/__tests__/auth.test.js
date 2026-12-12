import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/User.js', () => ({
  default: {
    create: vi.fn(),
    findOne: vi.fn(),
    findById: vi.fn(),
  },
}));

import app from '../app.js';
import User from '../models/User.js';
import authenticate from '../middleware/authenticate.js';
import authorizeRoles from '../middleware/authorizeRoles.js';
import { createAuthToken } from '../services/authService.js';
import bcrypt from 'bcryptjs';

const secret = 'test-secret-that-is-long-enough-for-jwt-signing';

function makeUser(overrides = {}) {
  return {
    _id: { toString: () => 'user-123' },
    name: 'Test User',
    email: 'test@example.edu',
    role: 'student',
    department: 'Engineering',
    isActive: true,
    passwordHash: 'stored-hash',
    ...overrides,
  };
}

function protectedAdminApp() {
  const testApp = express();
  testApp.get('/admin-only', authenticate, authorizeRoles('admin'), (req, res) => {
    res.json({ user: req.user });
  });
  return testApp;
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.JWT_SECRET = secret;
});

describe('authentication APIs', () => {
  it('registers a student, normalizes email, and returns no password hash', async () => {
    const user = makeUser();
    User.create.mockResolvedValue(user);

    const response = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: '  TEST@EXAMPLE.EDU ',
      password: 'secure-password',
      department: 'Engineering',
    });

    expect(response.status).toBe(201);
    expect(User.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'test@example.edu',
        role: 'student',
        passwordHash: expect.not.stringMatching(/^secure-password$/),
      })
    );
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(response.body.user.email).toBe('test@example.edu');
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('rejects duplicate email registration including unique-index races', async () => {
    User.create.mockRejectedValue({ code: 11000, keyPattern: { email: 1 } });

    const response = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'test@example.edu',
      password: 'secure-password',
      department: 'Engineering',
      role: 'faculty',
    });

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/already exists/i);
  });

  it('rejects invalid registration data and public admin registration', async () => {
    const missingFields = await request(app)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: 'short' });
    const adminRole = await request(app).post('/api/auth/register').send({
      name: 'Admin',
      email: 'admin@example.edu',
      password: 'secure-password',
      department: 'Administration',
      role: 'admin',
    });

    expect(missingFields.status).toBe(400);
    expect(adminRole.status).toBe(400);
    expect(User.create).not.toHaveBeenCalled();
  });

  it('logs in with valid credentials and returns a safe user', async () => {
    const passwordHash = await bcrypt.hash('secure-password', 4);
    const user = makeUser({ passwordHash });
    User.findOne.mockReturnValue({ select: vi.fn().mockResolvedValue(user) });

    const response = await request(app).post('/api/auth/login').send({
      email: ' TEST@EXAMPLE.EDU ',
      password: 'secure-password',
    });

    expect(response.status).toBe(200);
    expect(User.findOne).toHaveBeenCalledWith({ email: 'test@example.edu' });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('uses a generic login error for invalid credentials and inactive users', async () => {
    User.findOne.mockReturnValue({ select: vi.fn().mockResolvedValue(null) });
    const invalid = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.edu', password: 'wrong-password' });

    User.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue(makeUser({ isActive: false })),
    });
    const inactive = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.edu', password: 'secure-password' });

    expect(invalid.status).toBe(401);
    expect(inactive.status).toBe(401);
    expect(invalid.body.message).toBe('Invalid email or password');
    expect(inactive.body.message).toBe(invalid.body.message);
  });
});

describe('JWT authentication and authorization', () => {
  it.each([
    ['missing', undefined],
    ['invalid', 'not-a-token'],
    ['expired', jwt.sign({ sub: 'user-123' }, secret, { expiresIn: -1 })],
  ])('rejects a %s bearer token', async (_label, token) => {
    const testApp = protectedAdminApp();
    const req = request(testApp).get('/admin-only');
    const response = token ? await req.set('Authorization', `Bearer ${token}`) : await req;

    expect(response.status).toBe(401);
  });

  it('rejects valid tokens for missing and inactive users', async () => {
    const token = createAuthToken(makeUser());
    User.findById.mockResolvedValue(null);
    const missing = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    User.findById.mockResolvedValue(makeUser({ isActive: false }));
    const inactive = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(missing.status).toBe(401);
    expect(inactive.status).toBe(401);
  });

  it('returns the authenticated safe user from /me', async () => {
    User.findById.mockResolvedValue(makeUser());
    const token = createAuthToken(makeUser());
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      id: 'user-123',
      role: 'student',
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('enforces role authorization on protected routes', async () => {
    User.findById.mockResolvedValue(makeUser({ role: 'faculty' }));
    const token = createAuthToken(makeUser());
    const response = await request(protectedAdminApp())
      .get('/admin-only')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  it('allows the required role through protected routes', async () => {
    const admin = makeUser({ role: 'admin' });
    User.findById.mockResolvedValue(admin);
    const token = createAuthToken(admin);
    const response = await request(protectedAdminApp())
      .get('/admin-only')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user.role).toBe('admin');
  });
});
