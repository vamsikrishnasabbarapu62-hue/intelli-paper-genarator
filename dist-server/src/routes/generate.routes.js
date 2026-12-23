import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { generateQuestionPaper } from '../controllers/generate.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { generatePaperSchema } from '../utils/schemas.js';
const router = Router();
const generateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Generation rate limit exceeded. Please wait before generating another paper.',
        errorCode: 'RATE_LIMITED',
    },
});
router.post('/generate', authenticate, generateLimiter, validateBody(generatePaperSchema), generateQuestionPaper);
export default router;
