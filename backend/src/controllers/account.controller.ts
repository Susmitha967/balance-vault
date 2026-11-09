import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { generateAccountNumber } from '../utils/crypto.js';
import { AuditService } from '../services/audit.service.js';

const createAccountSchema = z.object({
  accountType: z.enum(['CHECKING', 'SAVINGS', 'VAULT'], {
    errorMap: () => ({ message: 'Account type must be CHECKING, SAVINGS, or VAULT.' }),
  }),
});

export class AccountController {
  public static async getUserAccounts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized.' } });
        return;
      }

      const accounts = await prisma.account.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'asc' },
        include: {
          _count: {
            select: { ledgerEntries: true },
          },
        },
      });

      res.status(200).json({
        success: true,
        data: accounts,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getAccountById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const account = await prisma.account.findUnique({
        where: { id },
        include: {
          ledgerEntries: {
            orderBy: { sequenceNumber: 'desc' },
            take: 20,
            include: {
              transaction: true,
            },
          },
        },
      });

      if (!account) {
        res.status(404).json({
          success: false,
          error: { code: 'ACCOUNT_NOT_FOUND', message: 'Account not found.' },
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: account,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async createAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized.' } });
        return;
      }

      const { accountType } = createAccountSchema.parse(req.body);

      // Verify onboarding status
      const onboarding = await prisma.onboarding.findUnique({
        where: { userId: req.user.id },
      });

      const initialStatus = onboarding && onboarding.status === 'APPROVED' ? 'ACTIVE' : 'PENDING_APPROVAL';

      const account = await prisma.account.create({
        data: {
          accountNumber: generateAccountNumber(),
          userId: req.user.id,
          accountType,
          currency: 'USD',
          balanceCents: BigInt(0),
          status: initialStatus,
        },
      });

      await AuditService.log({
        actorId: req.user.id,
        actorEmail: req.user.email,
        actorRole: req.user.role,
        action: 'ACCOUNT_CREATED',
        resourceType: 'ACCOUNT',
        resourceId: account.id,
        status: 'SUCCESS',
        metadata: {
          accountNumber: account.accountNumber,
          accountType,
          status: initialStatus,
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(201).json({
        success: true,
        data: account,
      });
    } catch (error) {
      next(error);
    }
  }
}

