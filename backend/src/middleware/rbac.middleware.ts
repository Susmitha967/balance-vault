import { Request, Response, NextFunction } from 'express';
import { AuditService } from '../services/audit.service.js';

export const requireRole = (...allowedRoles: Array<'USER' | 'ADMIN' | 'AUDITOR'>) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication required before checking permissions.',
        },
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      // Log unauthorized privilege escalation attempt to audit trail
      await AuditService.log({
        actorId: req.user.id,
        actorEmail: req.user.email,
        actorRole: req.user.role,
        action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
        resourceType: 'API_ENDPOINT',
        resourceId: req.originalUrl,
        status: 'FAILURE',
        metadata: {
          attemptedEndpoint: req.originalUrl,
          method: req.method,
          requiredRoles: allowedRoles,
          actualRole: req.user.role,
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Access denied. Requires one of [${allowedRoles.join(', ')}] role.`,
        },
      });
      return;
    }

    next();
  };
};

