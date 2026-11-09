import { Router } from 'express';
import { TransferController } from '../controllers/transfer.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { idempotencyMiddleware } from '../middleware/idempotency.middleware.js';
import { verifyAccountOwnership } from '../middleware/ownership.middleware.js';
import { rateLimiter } from '../middleware/rateLimiter.middleware.js';

const router = Router();

router.use(authenticateToken);

// Rate limiter for financial transactions (e.g. max 30 transactions per minute per user)
const transferLimiter = rateLimiter(30, 60000);

router.post(
  '/transfer',
  transferLimiter,
  verifyAccountOwnership('sourceAccountId'),
  idempotencyMiddleware,
  TransferController.executeTransfer
);

router.post(
  '/deposit',
  transferLimiter,
  verifyAccountOwnership('accountId'),
  idempotencyMiddleware,
  TransferController.executeDeposit
);

router.get('/transaction/:reference', TransferController.getTransactionByReference);

export default router;

