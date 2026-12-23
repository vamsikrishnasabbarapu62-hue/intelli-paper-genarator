import { Router } from 'express';
import { getDatabaseStatus } from '../config/database.js';
import { isGeminiConfigured } from '../config/gemini.js';
import authRoutes from './auth.routes.js';
import generateRoutes from './generate.routes.js';
import paperRoutes from './paper.routes.js';
import questionBankRoutes from './questionBank.routes.js';
import validationRoutes from './validation.routes.js';
const router = Router();
router.get('/health', (_req, res) => {
    res.status(200).json({
        success: true,
        service: 'ExamCraft AI Backend',
        status: 'ok',
        timestamp: new Date().toISOString(),
        dependencies: {
            database: getDatabaseStatus(),
            gemini: isGeminiConfigured() ? 'configured' : 'unconfigured',
        },
    });
});
router.get('/', (_req, res) => {
    res.status(200).json({
        success: true,
        name: 'ExamCraft AI REST API',
        version: '1.0.0',
        endpoints: {
            health: 'GET /api/health',
            auth: '/api/auth (POST /register, POST /login, GET /me, PUT /me, POST /change-password)',
            generate: 'POST /api/questions/generate',
            validation: 'POST /api/validation/check (alias: POST /api/papers/validate)',
            questionBank: '/api/question-bank (GET, POST, POST /bulk, GET /stats, GET/PUT/DELETE /:id)',
            papers: '/api/papers (GET, POST, GET/PUT/DELETE /:id, GET /:id/export)',
        },
    });
});
router.use('/auth', authRoutes);
router.use('/questions', generateRoutes);
router.use('/validation', validationRoutes);
router.use('/question-bank', questionBankRoutes);
router.use('/papers', paperRoutes);
export default router;
