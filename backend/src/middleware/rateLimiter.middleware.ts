import { Request, Response, NextFunction } from 'express';
import { checkRateLimit } from '../lib/redis.js';
import { config } from '../config/index.js';

export const rateLimiter = (
  maxRequests: number = config.rateLimitMaxRequests,
  windowMs: number = config.rateLimitWindowMs
) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Exclude health check endpoints from rate limiting
    if (req.path === '/health' || req.path === '/ready') {
      next();
      return;
    }

    const clientIdentifier = req.user?.id || req.ip || 'anonymous';
    const rateLimitKey = `rl:${clientIdentifier}:${req.path}`;

    try {
      const { allowed, remaining, resetTime } = await checkRateLimit(
        rateLimitKey,
        windowMs,
        maxRequests
      );

      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', remaining);
      res.setHeader('X-RateLimit-Reset', Math.ceil(resetTime / 1000));

      if (!allowed) {
        res.status(429).json({
          success: false,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests. Please slow down and try again later.',
            retryAfter: Math.ceil((resetTime - Date.now()) / 1000),
          },
        });
        return;
      }

      next();
    } catch (e) {
      next();
    }
  };
};

