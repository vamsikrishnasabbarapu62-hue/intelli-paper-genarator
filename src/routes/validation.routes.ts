import { Router } from 'express';
import { checkQuestionPaper } from '../controllers/validation.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { validatePaperSchema } from '../utils/schemas.js';

const router = Router();

router.post('/check', authenticate, validateBody(validatePaperSchema), checkQuestionPaper);

export default router;
