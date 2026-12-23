import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { changePassword, getCurrentTeacher, loginTeacher, registerTeacher, updateCurrentTeacher, } from '../controllers/auth.controller.js';
import { authenticate, requireDatabase } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { changePasswordSchema, loginSchema, registerSchema, updateProfileSchema, } from '../utils/schemas.js';
const router = Router();
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many authentication attempts. Please try again later.',
        errorCode: 'RATE_LIMITED',
    },
});
router.post('/register', authLimiter, requireDatabase, validateBody(registerSchema), registerTeacher);
router.post('/login', authLimiter, requireDatabase, validateBody(loginSchema), loginTeacher);
router.get('/me', authenticate, getCurrentTeacher);
router.put('/me', authenticate, validateBody(updateProfileSchema), updateCurrentTeacher);
router.post('/change-password', authenticate, validateBody(changePasswordSchema), changePassword);
export default router;
