import { Router } from 'express';
import { OnboardingController } from '../controllers/onboarding.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/submit', authenticateToken, OnboardingController.submit);
router.get('/status', authenticateToken, OnboardingController.getStatus);

export default router;

