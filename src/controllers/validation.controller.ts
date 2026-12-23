import type { Response } from 'express';
import { isDatabaseReady } from '../config/database.js';
import { QuestionPaperModel } from '../models/QuestionPaper.model.js';
import { validateQuestionPaper } from '../services/validation.service.js';
import type {
  AuthenticatedRequest,
  DifficultyDistribution,
  DifficultyLevel,
  ExamQuestion,
  QuestionType,
  UnitDetail,
} from '../types/exam.types.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

interface ValidationRequestBody {
  paperId?: string;
  subject?: string;
  totalMarks?: number;
  units?: UnitDetail[];
  difficulty?: DifficultyLevel;
  difficultyDistribution?: DifficultyDistribution;
  questionTypes?: QuestionType[];
  questions?: ExamQuestion[];
}

export const checkQuestionPaper = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const body = req.body as ValidationRequestBody;

  if (body.paperId) {
    if (!isDatabaseReady()) {
      throw ApiError.serviceUnavailable(
        'MongoDB is not connected. Provide full paper payload or configure MONGODB_URI.',
        'DATABASE_UNAVAILABLE'
      );
    }

    const paper = await QuestionPaperModel.findOne({
      _id: body.paperId,
      ownerId: req.user!.id,
    });

    if (!paper) {
      throw ApiError.notFound('Question paper not found.', 'PAPER_NOT_FOUND');
    }

    const validation = validateQuestionPaper({
      totalMarks: body.totalMarks ?? paper.totalMarks,
      units: body.units ?? paper.units,
      difficulty: body.difficulty ?? paper.difficulty,
      difficultyDistribution: body.difficultyDistribution ?? paper.difficultyDistribution,
      questionTypes: body.questionTypes ?? paper.questionTypes,
      questions: body.questions ?? paper.questions,
    });

    paper.validationSummary = validation;
    await paper.save();

    res.status(200).json({
      success: true,
      message: validation.summary,
      data: {
        paperId: paper.id,
        validation,
      },
    });
    return;
  }

  const validation = validateQuestionPaper({
    totalMarks: body.totalMarks!,
    units: body.units,
    difficulty: body.difficulty,
    difficultyDistribution: body.difficultyDistribution,
    questionTypes: body.questionTypes,
    questions: body.questions!,
  });

  res.status(200).json({
    success: true,
    message: validation.summary,
    data: { validation },
  });
});
