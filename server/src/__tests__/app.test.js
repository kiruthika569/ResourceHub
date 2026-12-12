import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../app.js';

describe('Express app', () => {
  it('returns a healthy response at /api/health', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('uses the centralized handler for unknown routes', async () => {
    const response = await request(app).get('/missing');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Route not found' });
  });
});
