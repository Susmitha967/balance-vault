import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';
import { rateLimiter } from '../middleware/rateLimiter.middleware.js';

const router = Router();

// 1. First Administrator Bootstrap endpoint (strictly rate limited to prevent brute force)
const bootstrapLimiter = rateLimiter(5, 600000); // Max 5 requests per 10 minutes
router.post('/bootstrap', bootstrapLimiter, AdminController.bootstrapAdmin);

// All subsequent administrative routes require valid JWT AND 'ADMIN' or 'AUDITOR' role
router.use(authenticateToken);
router.use(requireRole('ADMIN'));

router.get('/metrics', AdminController.getMetrics);
router.get('/users', AdminController.getUsers);
router.patch('/users/:id/status', AdminController.updateUserStatus);
router.post('/onboarding/:id/review', AdminController.reviewOnboarding);
router.patch('/accounts/:id/status', AdminController.updateAccountStatus);
router.get('/audit-logs', AdminController.getAuditLogs);

export default router;

