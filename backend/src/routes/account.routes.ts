import { Router } from 'express';
import { AccountController } from '../controllers/account.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { verifyAccountOwnership } from '../middleware/ownership.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', AccountController.getUserAccounts);
router.post('/create', AccountController.createAccount);
router.get('/:id', verifyAccountOwnership('id'), AccountController.getAccountById);

export default router;

