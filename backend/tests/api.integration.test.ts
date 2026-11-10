import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/index.js';
import { config } from '../config/index.js';

describe('BalanceVault API Integration Tests', () => {
  it('GET /health - should return 200 with server status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });

  it('GET /api/admin/metrics - should reject unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/admin/metrics');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('POST /api/auth/register - should validate input schema (reject invalid email)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      password: 'short',
      fullName: 'A',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/admin/bootstrap - should reject invalid bootstrap secret with 403', async () => {
    const res = await request(app).post('/api/admin/bootstrap').send({
      email: 'attacker@evil.com',
      password: 'Password123!',
      fullName: 'Attacker Admin',
      bootstrapSecret: 'wrong-secret-key',
    });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_BOOTSTRAP_SECRET');
  });

  it('GET /api/ledger/verify - should allow public or auditor ledger proof check', async () => {
    const res = await request(app).get('/api/ledger/verify');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('valid');
  });
});

