import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { isRedisConnected } from '../lib/redis.js';

const router = Router();

router.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

router.get('/ready', async (req: Request, res: Response) => {
  const checks: Record<string, { status: string; latencyMs?: number; error?: string }> = {};
  let isReady = true;

  // 1. Database Check
  const dbStart = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = {
      status: 'connected',
      latencyMs: Date.now() - dbStart,
    };
  } catch (err: any) {
    isReady = false;
    checks.database = {
      status: 'disconnected',
      error: err.message,
    };
  }

  // 2. Redis Check (Non-critical: system falls back to in-memory)
  checks.redis = {
    status: isRedisConnected() ? 'connected' : 'memory_fallback_active',
  };

  const statusCode = isReady ? 200 : 503;
  res.status(statusCode).json({
    status: isReady ? 'ready' : 'unready',
    timestamp: new Date().toISOString(),
    checks,
  });
});

export default router;

