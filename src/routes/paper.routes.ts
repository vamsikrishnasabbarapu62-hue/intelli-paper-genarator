import { Router } from 'express';
import { checkQuestionPaper } from '../controllers/validation.controller.js';
import {
  createPaper,
  deletePaper,
  exportPaper,
  getPaperById,
  listPapers,
  updatePaper,
} from '../controllers/paper.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  validateBody,
  validateObjectIdParam,
  validateQuery,
} from '../middleware/validate.middleware.js';
import {
  createPaperSchema,
  paperQuerySchema,
  updatePaperSchema,
  validatePaperSchema,
} from '../utils/schemas.js';

const router = Router();

router.use(authenticate);

router.post('/validate', validateBody(validatePaperSchema), checkQuestionPaper);
router.get('/', validateQuery(paperQuerySchema), listPapers);
router.post('/', validateBody(createPaperSchema), createPaper);
router.get('/:id/export', validateObjectIdParam('id'), exportPaper);
router.get('/:id', validateObjectIdParam('id'), getPaperById);
router.put('/:id', validateObjectIdParam('id'), validateBody(updatePaperSchema), updatePaper);
router.delete('/:id', validateObjectIdParam('id'), deletePaper);

export default router;
