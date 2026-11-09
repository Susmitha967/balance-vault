import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { AuditService } from '../services/audit.service.js';

const onboardingSchema = z.object({
  dateOfBirth: z.string().min(4, 'Valid Date of Birth is required.'),
  address: z.string().min(5, 'Full residential address is required.'),
  governmentIdType: z.enum(['PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE'], {
    errorMap: () => ({ message: 'Government ID type must be PASSPORT, NATIONAL_ID, or DRIVERS_LICENSE.' }),
  }),
  governmentIdNumber: z.string().min(4, 'Valid Government ID number is required.'),
});

export class OnboardingController {
  public static async submit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized.' } });
        return;
      }

      const data = onboardingSchema.parse(req.body);

      // Check existing onboarding record
      const existing = await prisma.onboarding.findUnique({
        where: { userId: req.user.id },
      });

      if (existing && existing.status === 'APPROVED') {
        res.status(400).json({
          success: false,
          error: {
            code: 'ALREADY_APPROVED',
            message: 'Your account onboarding has already been approved.',
          },
        });
        return;
      }

      const onboarding = await prisma.onboarding.upsert({
        where: { userId: req.user.id },
        update: {
          dateOfBirth: data.dateOfBirth,
          address: data.address,
          governmentIdType: data.governmentIdType,
          governmentIdNumber: data.governmentIdNumber,
          status: 'PENDING',
          rejectionReason: null,
          reviewedBy: null,
          reviewedAt: null,
        },
        create: {
          userId: req.user.id,
          dateOfBirth: data.dateOfBirth,
          address: data.address,
          governmentIdType: data.governmentIdType,
          governmentIdNumber: data.governmentIdNumber,
          status: 'PENDING',
        },
      });

      await AuditService.log({
        actorId: req.user.id,
        actorEmail: req.user.email,
        actorRole: req.user.role,
        action: 'ONBOARDING_SUBMITTED',
        resourceType: 'ONBOARDING',
        resourceId: onboarding.id,
        status: 'SUCCESS',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(200).json({
        success: true,
        data: onboarding,
        message: 'Onboarding application submitted for administrative review.',
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized.' } });
        return;
      }

      const onboarding = await prisma.onboarding.findUnique({
        where: { userId: req.user.id },
      });

      res.status(200).json({
        success: true,
        data: onboarding || { status: 'NOT_SUBMITTED' },
      });
    } catch (error) {
      next(error);
    }
  }
}

