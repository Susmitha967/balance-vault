import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { LedgerService } from '../services/ledger.service.js';

export class LedgerController {
  /**
   * Cryptographically verify all entries in the ledger.
   * Proves mathematically that no entry has been forged, omitted, or altered.
   */
  public static async verifyIntegrity(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const verification = await LedgerService.verifyLedgerIntegrity();

      res.status(200).json({
        success: true,
        data: verification,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reconcile all account balances against the ledger.
   * Proves that balance == sum(credits) - sum(debits).
   */
  public static async reconcile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const reconciliation = await LedgerService.reconcileAllAccounts();

      res.status(200).json({
        success: true,
        data: reconciliation,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get public or user-scoped ledger entries with cryptographic proof hashes.
   */
  public static async getLedgerEntries(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
      const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) || '20', 10)));
      const skip = (page - 1) * limit;

      const accountId = req.query.accountId as string | undefined;

      const where: any = {};
      if (accountId) {
        where.accountId = accountId;
      }

      const [entries, total] = await Promise.all([
        prisma.ledgerEntry.findMany({
          where,
          orderBy: { sequenceNumber: 'desc' },
          skip,
          take: limit,
          include: {
            account: {
              select: {
                accountNumber: true,
                accountType: true,
              },
            },
            transaction: {
              select: {
                reference: true,
                type: true,
                description: true,
              },
            },
          },
        }),
        prisma.ledgerEntry.count({ where }),
      ]);

      res.status(200).json({
        success: true,
        data: entries,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

