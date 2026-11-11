import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { hashPassword, verifyPassword, generateAccountNumber } from '../utils/crypto.js';
import { config } from '../config/index.js';
import { AuditService } from '../services/audit.service.js';

const registerSchema = z.object({
  email: z.string().email('Invalid email address format.'),
  password: z.string().min(8, 'Password must be at least 8 characters long.'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters.'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export class AuthController {
  public static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password, fullName } = registerSchema.parse(req.body);

      // Check for existing user
      const existing = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (existing) {
        res.status(409).json({
          success: false,
          error: {
            code: 'EMAIL_ALREADY_EXISTS',
            message: 'An account with this email address is already registered.',
          },
        });
        return;
      }

      const passwordHash = await hashPassword(password);

      // Transaction: create user and default primary account
      const result = await prisma.$transaction(async (tx: any) => {
        const user = await tx.user.create({
          data: {
            email: email.toLowerCase(),
            passwordHash,
            fullName,
            role: 'USER', // Security: strictly enforce USER role on public signup
            status: 'ACTIVE',
          },
        });

        // Create initial default checking account (pending onboarding approval)
        const account = await tx.account.create({
          data: {
            accountNumber: generateAccountNumber(),
            userId: user.id,
            accountType: 'CHECKING',
            currency: 'USD',
            balanceCents: BigInt(0),
            status: 'PENDING_APPROVAL',
          },
        });

        return { user, account };
      });

      // Audit log event
      await AuditService.log({
        actorId: result.user.id,
        actorEmail: result.user.email,
        actorRole: result.user.role,
        action: 'USER_REGISTERED',
        resourceType: 'USER',
        resourceId: result.user.id,
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      // Generate JWT
      const token = jwt.sign(
        {
          id: result.user.id,
          email: result.user.email,
          role: result.user.role,
        },
        config.jwtSecret,
        { expiresIn: config.jwtExpiresIn as any }
      );

      res.status(201).json({
        success: true,
        data: {
          token,
          user: {
            id: result.user.id,
            email: result.user.email,
            fullName: result.user.fullName,
            role: result.user.role,
            status: result.user.status,
          },
          primaryAccount: {
            id: result.account.id,
            accountNumber: result.account.accountNumber,
            accountType: result.account.accountType,
            status: result.account.status,
            balanceCents: result.account.balanceCents.toString(),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = loginSchema.parse(req.body);

      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (!user) {
        // Safe message: do not reveal email existence
        res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password combination.',
          },
        });
        return;
      }

      const isValidPassword = await verifyPassword(password, user.passwordHash);

      if (!isValidPassword) {
        await AuditService.log({
          actorEmail: email,
          action: 'AUTH_LOGIN_FAILED',
          resourceType: 'USER',
          resourceId: user.id,
          status: 'FAILURE',
          metadata: { reason: 'Incorrect password' },
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
        });

        res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password combination.',
          },
        });
        return;
      }

      if (user.status !== 'ACTIVE') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCOUNT_SUSPENDED',
            message: `Account is ${user.status.toLowerCase()}. Please contact administrator.`,
          },
        });
        return;
      }

      // Generate JWT
      const token = jwt.sign(
        {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        config.jwtSecret,
        { expiresIn: config.jwtExpiresIn as any }
      );

      // Audit log success
      await AuditService.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'AUTH_LOGIN_SUCCESS',
        resourceType: 'USER',
        resourceId: user.id,
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            status: user.status,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
        return;
      }

      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          createdAt: true,
          onboarding: true,
          accounts: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.user) {
        await AuditService.log({
          actorId: req.user.id,
          actorEmail: req.user.email,
          actorRole: req.user.role,
          action: 'AUTH_LOGOUT',
          resourceType: 'USER',
          resourceId: req.user.id,
          status: 'SUCCESS',
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
        });
      }

      res.status(200).json({
        success: true,
        data: { message: 'Logged out successfully.' },
      });
    } catch (error) {
      next(error);
    }
  }
}

