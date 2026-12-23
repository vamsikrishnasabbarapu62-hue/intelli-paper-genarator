import { Router } from 'express';
import {
  bulkCreateQuestions,
  createQuestion,
  deleteQuestion,
  getQuestionBankStats,
  getQuestionById,
  listQuestions,
  updateQuestion,
} from '../controllers/questionBank.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  validateBody,
  validateObjectIdParam,
  validateQuery,
} from '../middleware/validate.middleware.js';
import {
  bulkCreateBankQuestionsSchema,
  createBankQuestionSchema,
  questionBankQuerySchema,
  updateBankQuestionSchema,
} from '../utils/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getQuestionBankStats);
router.post('/bulk', validateBody(bulkCreateBankQuestionsSchema), bulkCreateQuestions);
router.get('/', validateQuery(questionBankQuerySchema), listQuestions);
router.post('/', validateBody(createBankQuestionSchema), createQuestion);
router.get('/:id', validateObjectIdParam('id'), getQuestionById);
router.put('/:id', validateObjectIdParam('id'), validateBody(updateBankQuestionSchema), updateQuestion);
router.delete('/:id', validateObjectIdParam('id'), deleteQuestion);

export default router;
