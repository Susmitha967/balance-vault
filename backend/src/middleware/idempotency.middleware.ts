import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';

export const idempotencyMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const idempotencyKey = (req.headers['idempotency-key'] || req.headers['x-idempotency-key']) as string;

  // If no idempotency key provided, proceed normally
  if (!idempotencyKey || !req.user) {
    next();
    return;
  }

  try {
    const paramsHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(req.body || {}))
      .digest('hex');

    const existing = await prisma.idempotencyKey.findUnique({
      where: { key: idempotencyKey },
    });

    if (existing) {
      if (existing.userId !== req.user.id) {
        res.status(409).json({
          success: false,
          error: {
            code: 'IDEMPOTENCY_CONFLICT',
            message: 'Idempotency key belongs to another user.',
          },
        });
        return;
      }

      if (existing.paramsHash !== paramsHash) {
        res.status(422).json({
          success: false,
          error: {
            code: 'IDEMPOTENCY_PAYLOAD_MISMATCH',
            message: 'Idempotency key already used with different request parameters.',
          },
        });
        return;
      }

      // Return cached response if completed
      if (existing.statusCode && existing.responseBody) {
        res.setHeader('X-Cache-Lookup', 'IDEMPOTENT_HIT');
        res.status(existing.statusCode).json(JSON.parse(existing.responseBody));
        return;
      }
    }

    // Capture response to cache
    const originalJson = res.json.bind(res);
    res.json = function (body: any) {
      // Store in background
      const statusCode = res.statusCode;
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      prisma.idempotencyKey
        .upsert({
          where: { key: idempotencyKey },
          update: {
            statusCode,
            responseBody: JSON.stringify(body),
          },
          create: {
            key: idempotencyKey,
            userId: req.user!.id,
            path: req.originalUrl,
            paramsHash,
            statusCode,
            responseBody: JSON.stringify(body),
            expiresAt,
          },
        })
        .catch((err: any) => console.error('Failed to cache idempotency key:', err));

      return originalJson(body);
    };

    next();
  } catch (err) {
    console.error('Idempotency error:', err);
    next();
  }
};

