import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { LedgerService } from '../services/ledger.service.js';

const transferSchema = z.object({
  sourceAccountId: z.string().uuid('Source account must be a valid ID.'),
  destinationAccountNumber: z.string().min(4, 'Destination account number is required.'),
  amount: z.number().positive('Amount must be positive.').max(1000000, 'Single transfer limit is $1,000,000.'),
  description: z.string().max(255).optional(),
});

const depositSchema = z.object({
  accountId: z.string().uuid('Account ID must be a valid ID.'),
  amount: z.number().positive('Deposit amount must be positive.').max(500000, 'Max single deposit is $500,000.'),
  description: z.string().max(255).optional(),
});

export class TransferController {
  public static async executeTransfer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized.' } });
        return;
      }

      const { sourceAccountId, destinationAccountNumber, amount, description } = transferSchema.parse(req.body);
      const idempotencyKey = (req.headers['idempotency-key'] || req.headers['x-idempotency-key']) as string | undefined;

      // Convert dollar amount to integer minor units (cents)
      const amountCents = BigInt(Math.round(amount * 100));

      // Resolve destination account by account number
      const destinationAccount = await prisma.account.findUnique({
        where: { accountNumber: destinationAccountNumber.trim() },
      });

      if (!destinationAccount) {
        res.status(404).json({
          success: false,
          error: {
            code: 'DESTINATION_NOT_FOUND',
            message: `Destination account with number '${destinationAccountNumber}' does not exist.`,
          },
        });
        return;
      }

      const result = await LedgerService.executeTransfer({
        sourceAccountId,
        destinationAccountId: destinationAccount.id,
        amountCents,
        description,
        idempotencyKey,
        actorId: req.user.id,
        actorEmail: req.user.email,
        actorRole: req.user.role,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: {
          transaction: result.transaction,
          sourceAccount: result.sourceAccount,
        },
        message: 'Transfer successfully processed and committed to the provable ledger.',
      });
    } catch (error: any) {
      if (error.message.includes('Insufficient funds') || error.message.includes('cannot receive funds') || error.message.includes('cannot initiate transfers')) {
        res.status(400).json({
          success: false,
          error: {
            code: 'TRANSFER_REJECTED',
            message: error.message,
          },
        });
        return;
      }
      next(error);
    }
  }

  public static async executeDeposit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized.' } });
        return;
      }

      const { accountId, amount, description } = depositSchema.parse(req.body);
      const idempotencyKey = (req.headers['idempotency-key'] || req.headers['x-idempotency-key']) as string | undefined;

      const amountCents = BigInt(Math.round(amount * 100));

      const result = await LedgerService.executeDeposit({
        accountId,
        amountCents,
        description: description || 'Synthetic Educational Deposit',
        idempotencyKey,
        actorId: req.user.id,
        actorEmail: req.user.email,
        actorRole: req.user.role,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: {
          transaction: result.transaction,
          account: result.account,
        },
        message: 'Deposit successfully credited and balanced in the provable ledger.',
      });
    } catch (error: any) {
      if (error.message.includes('Cannot deposit to account in')) {
        res.status(400).json({
          success: false,
          error: { code: 'ACCOUNT_STATUS_ERROR', message: error.message },
        });
        return;
      }
      next(error);
    }
  }

  public static async getTransactionByReference(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { reference } = req.params;

      const transaction = await prisma.transaction.findUnique({
        where: { reference },
        include: {
          ledgerEntries: {
            include: {
              account: {
                select: {
                  accountNumber: true,
                  accountType: true,
                },
              },
            },
          },
        },
      });

      if (!transaction) {
        res.status(404).json({
          success: false,
          error: { code: 'TRANSACTION_NOT_FOUND', message: 'Transaction record not found.' },
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: transaction,
      });
    } catch (error) {
      next(error);
    }
  }
}

