import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { config } from '../config/index.js';
import { hashPassword } from '../utils/crypto.js';
import { AuditService } from '../services/audit.service.js';
import { LedgerService } from '../services/ledger.service.js';

const bootstrapSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  bootstrapSecret: z.string().min(1),
});

const reviewOnboardingSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  rejectionReason: z.string().optional(),
});

const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
});

const updateAccountStatusSchema = z.object({
  status: z.enum(['PENDING_APPROVAL', 'ACTIVE', 'FROZEN', 'CLOSED']),
});

export class AdminController {
  /**
   * Secure First Administrator Bootstrap endpoint.
   * Protects against unauthenticated escalation by requiring the server-side ADMIN_BOOTSTRAP_SECRET.
   */
  public static async bootstrapAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password, fullName, bootstrapSecret } = bootstrapSchema.parse(req.body);

      // Verify bootstrap secret
      if (bootstrapSecret !== config.adminBootstrapSecret) {
        await AuditService.log({
          actorEmail: email,
          action: 'ADMIN_BOOTSTRAP_FAILED',
          resourceType: 'SYSTEM',
          status: 'FAILURE',
          metadata: { reason: 'Invalid bootstrap secret' },
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
        });

        res.status(403).json({
          success: false,
          error: {
            code: 'INVALID_BOOTSTRAP_SECRET',
            message: 'Invalid administrative bootstrap secret key.',
          },
        });
        return;
      }

      const passwordHash = await hashPassword(password);

      // Upsert admin user
      const admin = await prisma.user.upsert({
        where: { email: email.toLowerCase() },
        update: {
          fullName,
          role: 'ADMIN',
          status: 'ACTIVE',
        },
        create: {
          email: email.toLowerCase(),
          passwordHash,
          fullName,
          role: 'ADMIN',
          status: 'ACTIVE',
        },
      });

      await AuditService.log({
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: 'ADMIN',
        action: 'ADMIN_BOOTSTRAPPED',
        resourceType: 'USER',
        resourceId: admin.id,
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        message: 'Administrator account successfully initialized.',
        data: {
          id: admin.id,
          email: admin.email,
          fullName: admin.fullName,
          role: admin.role,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getMetrics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const [
        totalUsers,
        activeUsers,
        pendingOnboardingCount,
        totalAccounts,
        totalTransactions,
        recentAudits,
        integrityCheck,
      ] = await Promise.all([
        prisma.user.count({ where: { role: 'USER' } }),
        prisma.user.count({ where: { role: 'USER', status: 'ACTIVE' } }),
        prisma.onboarding.count({ where: { status: 'PENDING' } }),
        prisma.account.count({ where: { accountType: { not: 'SYSTEM_RESERVE' } } }),
        prisma.transaction.count(),
        prisma.auditLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
        LedgerService.verifyLedgerIntegrity(),
      ]);

      // Calculate total balances
      const accounts = await prisma.account.findMany({
        where: { accountType: { not: 'SYSTEM_RESERVE' } },
        select: { balanceCents: true },
      });

      const totalBalanceCents = accounts.reduce((sum: bigint, acc: any) => sum + acc.balanceCents, BigInt(0));

      res.status(200).json({
        success: true,
        data: {
          users: {
            total: totalUsers,
            active: activeUsers,
            inactive: totalUsers - activeUsers,
            pendingOnboarding: pendingOnboardingCount,
          },
          accounts: {
            total: totalAccounts,
            totalBalanceCents: totalBalanceCents.toString(),
            totalBalanceDollars: (Number(totalBalanceCents) / 100).toFixed(2),
          },
          transactions: {
            total: totalTransactions,
          },
          ledger: {
            integrityVerified: integrityCheck.valid,
            totalEntries: integrityCheck.totalEntries,
            latestHash: integrityCheck.latestHash,
          },
          recentActivity: recentAudits,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
      const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) || '20', 10)));
      const skip = (page - 1) * limit;

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            status: true,
            createdAt: true,
            onboarding: true,
            accounts: {
              select: {
                id: true,
                accountNumber: true,
                accountType: true,
                balanceCents: true,
                status: true,
              },
            },
          },
        }),
        prisma.user.count(),
      ]);

      res.status(200).json({
        success: true,
        data: users,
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

  public static async updateUserStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = updateUserStatusSchema.parse(req.body);

      // Prevent self-demotion or self-suspension
      if (req.user?.id === id) {
        res.status(400).json({
          success: false,
          error: { message: 'Administrators cannot alter their own user status.' },
        });
        return;
      }

      const updated = await prisma.user.update({
        where: { id },
        data: { status },
      });

      await AuditService.log({
        actorId: req.user?.id,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        action: 'USER_STATUS_UPDATED',
        resourceType: 'USER',
        resourceId: id,
        status: 'SUCCESS',
        metadata: { newStatus: status },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async reviewOnboarding(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params; // onboarding id
      const { status, rejectionReason } = reviewOnboardingSchema.parse(req.body);

      const onboarding = await prisma.onboarding.findUnique({
        where: { id },
        include: { user: true },
      });

      if (!onboarding) {
        res.status(404).json({ success: false, error: { message: 'Onboarding application not found.' } });
        return;
      }

      const result = await prisma.$transaction(async (tx: any) => {
        const updatedOnboarding = await tx.onboarding.update({
          where: { id },
          data: {
            status,
            rejectionReason: status === 'REJECTED' ? rejectionReason || 'Information could not be verified' : null,
            reviewedBy: req.user?.id,
            reviewedAt: new Date(),
          },
        });

        // If approved, activate all pending accounts for this user
        if (status === 'APPROVED') {
          await tx.account.updateMany({
            where: {
              userId: onboarding.userId,
              status: 'PENDING_APPROVAL',
            },
            data: {
              status: 'ACTIVE',
            },
          });
        }

        return updatedOnboarding;
      });

      await AuditService.log({
        actorId: req.user?.id,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        action: status === 'APPROVED' ? 'ONBOARDING_APPROVED' : 'ONBOARDING_REJECTED',
        resourceType: 'ONBOARDING',
        resourceId: id,
        status: 'SUCCESS',
        metadata: {
          targetUserId: onboarding.userId,
          rejectionReason,
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: result,
        message: `Onboarding application has been ${status.toLowerCase()}.`,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async updateAccountStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = updateAccountStatusSchema.parse(req.body);

      const updated = await prisma.account.update({
        where: { id },
        data: { status },
      });

      await AuditService.log({
        actorId: req.user?.id,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        action: 'ACCOUNT_STATUS_CHANGED',
        resourceType: 'ACCOUNT',
        resourceId: id,
        status: 'SUCCESS',
        metadata: { newStatus: status },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { actorId, action, resourceType, status, page, limit } = req.query;

      const logs = await AuditService.getLogs({
        actorId: actorId as string,
        action: action as string,
        resourceType: resourceType as string,
        status: status as string,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
      });

      res.status(200).json({
        success: true,
        ...logs,
      });
    } catch (error) {
      next(error);
    }
  }
}

