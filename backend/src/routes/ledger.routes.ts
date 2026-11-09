import { Router } from 'express';
import { LedgerController } from '../controllers/ledger.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

// Ledger verification can be inspected by authenticated users or auditors
router.get('/verify', LedgerController.verifyIntegrity);
router.get('/reconcile', authenticateToken, LedgerController.reconcile);
router.get('/entries', authenticateToken, LedgerController.getLedgerEntries);

export default router;

