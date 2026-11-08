import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';

/**
 * Ensures that normal users can only access or operate on accounts they own.
 * Administrators bypass ownership checks.
 */
export const verifyAccountOwnership = (paramKey: string = 'id') => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ success: false, error: { message: 'Authentication required.' } });
      return;
    }

    // Admins bypass ownership checks
    if (req.user.role === 'ADMIN') {
      next();
      return;
    }

    const accountId = req.params[paramKey] || req.body[paramKey] || req.body.sourceAccountId;

    if (!accountId) {
      res.status(400).json({ success: false, error: { message: `Missing account identifier [${paramKey}].` } });
      return;
    }

    const account = await prisma.account.findUnique({
      where: { id: accountId },
      select: { userId: true },
    });

    if (!account) {
      res.status(404).json({ success: false, error: { message: 'Account not found.' } });
      return;
    }

    if (account.userId !== req.user.id) {
      res.status(403).json({
        success: false,
        error: {
          code: 'IDOR_REJECTED',
          message: 'Access denied: You do not have ownership of this financial account.',
        },
      });
      return;
    }

    next();
  };
};

