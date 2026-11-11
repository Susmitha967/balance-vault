import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from backend/.env or root .env
dotenv.config();

const parseSafePort = (val?: string): number => {
  if (!val) return 10000;
  const digits = val.toString().replace(/[^0-9]/g, '');
  const parsed = parseInt(digits, 10);
  return !isNaN(parsed) && parsed > 0 && parsed < 65536 ? parsed : 10000;
};

const parseSafeInt = (val?: string, fallback: number = 0): number => {
  if (!val) return fallback;
  const digits = val.toString().replace(/[^0-9]/g, '');
  const parsed = parseInt(digits, 10);
  return !isNaN(parsed) ? parsed : fallback;
};

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseSafePort(process.env.PORT),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/balancevault?schema=public',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  jwtSecret: process.env.JWT_SECRET || 'balancevault-development-jwt-secret-replace-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'balancevault-development-refresh-secret',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  adminBootstrapSecret: process.env.ADMIN_BOOTSTRAP_SECRET || 'bv-admin-bootstrap-secret-2026-auth',
  rateLimitWindowMs: parseSafeInt(process.env.RATE_LIMIT_WINDOW_MS, 60000),
  rateLimitMaxRequests: parseSafeInt(process.env.RATE_LIMIT_MAX_REQUESTS, 100),
  systemReserveAccountNumber: process.env.SYSTEM_RESERVE_ACCOUNT_NUMBER || 'BV-RESERVE-000000',
};
