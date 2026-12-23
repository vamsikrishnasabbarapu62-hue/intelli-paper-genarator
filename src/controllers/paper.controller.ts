import type { Response } from 'express';
import {
  QuestionPaperModel,
  type IQuestionPaperDocument,
} from '../models/QuestionPaper.model.js';
import { buildExportPayload, formatExportAsPlainText } from '../services/export.service.js';
import { validateQuestionPaper } from '../services/validation.service.js';
import type {
  AuthenticatedRequest,
  DifficultyLevel,
  PaperStatus,
} from '../types/exam.types.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/sanitize.js';

export const createPaper = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const body = req.body as Record<string, unknown>;

  const validation = validateQuestionPaper({
    totalMarks: body.totalMarks as number,
    units: body.units as IQuestionPaperDocument['units'],
    difficulty: body.difficulty as DifficultyLevel,
    difficultyDistribution: body.difficultyDistribution as IQuestionPaperDocument['difficultyDistribution'],
    questionTypes: body.questionTypes as IQuestionPaperDocument['questionTypes'],
    questions: body.questions as IQuestionPaperDocument['questions'],
  });

  const paper = await QuestionPaperModel.create({
    ...body,
    ownerId: req.user!.id,
    validationSummary: validation,
  });

  res.status(201).json({
    success: true,
    message: 'Question paper saved successfully.',
    data: {
      paper: paper.toJSON(),
      validation,
    },
  });
});

export const listPapers = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const query = req.query as unknown as {
    subject?: string;
    difficulty?: DifficultyLevel;
    status?: PaperStatus;
    search?: string;
    page: number;
    limit: number;
    sortBy: 'createdAt' | 'updatedAt' | 'totalMarks' | 'examTitle' | 'subject';
    sortOrder: 'asc' | 'desc';
  };

  const filter: Record<string, unknown> = {
    ownerId: req.user!.id,
  };

  if (query.subject) {
    filter.subject = { $regex: escapeRegex(query.subject), $options: 'i' };
  }
  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.search) {
    const safeRegex = escapeRegex(query.search);
    filter.$or = [
      { examTitle: { $regex: safeRegex, $options: 'i' } },
      { subject: { $regex: safeRegex, $options: 'i' } },
      { courseCode: { $regex: safeRegex, $options: 'i' } },
    ];
  }

  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;
  const sort: Record<string, 1 | -1> = { [query.sortBy]: sortDirection };
  const skip = (query.page - 1) * query.limit;

  const [papers, total] = await Promise.all([
    QuestionPaperModel.find(filter)
      .select('-syllabus')
      .sort(sort)
      .skip(skip)
      .limit(query.limit),
    QuestionPaperModel.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      papers: papers.map((p) => p.toJSON()),
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    },
  });
});

export const getPaperById = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const paper = await QuestionPaperModel.findOne({
    _id: req.params.id,
    ownerId: req.user!.id,
  });

  if (!paper) {
    throw ApiError.notFound('Question paper not found.', 'PAPER_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { paper: paper.toJSON() },
  });
});

export const updatePaper = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const paper = await QuestionPaperModel.findOne({
    _id: req.params.id,
    ownerId: req.user!.id,
  });

  if (!paper) {
    throw ApiError.notFound('Question paper not found.', 'PAPER_NOT_FOUND');
  }

  const updates = req.body as Record<string, unknown>;
  Object.assign(paper, updates);

  const validation = validateQuestionPaper({
    totalMarks: paper.totalMarks,
    units: paper.units,
    difficulty: paper.difficulty,
    difficultyDistribution: paper.difficultyDistribution,
    questionTypes: paper.questionTypes,
    questions: paper.questions,
  });
  paper.validationSummary = validation;

  await paper.save();

  res.status(200).json({
    success: true,
    message: 'Question paper updated successfully.',
    data: {
      paper: paper.toJSON(),
      validation,
    },
  });
});

export const deletePaper = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const deleted = await QuestionPaperModel.findOneAndDelete({
    _id: req.params.id,
    ownerId: req.user!.id,
  });

  if (!deleted) {
    throw ApiError.notFound('Question paper not found.', 'PAPER_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    message: 'Question paper deleted successfully.',
    data: { id: deleted.id },
  });
});

export const exportPaper = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const paper = await QuestionPaperModel.findOne({
    _id: req.params.id,
    ownerId: req.user!.id,
  });

  if (!paper) {
    throw ApiError.notFound('Question paper not found.', 'PAPER_NOT_FOUND');
  }

  const includeAnswersParam = req.query.includeAnswers;
  const includeAnswers =
    typeof includeAnswersParam === 'string'
      ? includeAnswersParam.toLowerCase() !== 'false'
      : paper.includeAnswerKey;

  const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'json';
  const exportPayload = buildExportPayload(paper, req.user!, includeAnswers);

  if (format === 'text' || format === 'txt') {
    const textContent = formatExportAsPlainText(exportPayload);
    const safeFileName = paper.examTitle.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60) || 'exam_paper';
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}.txt"`);
    res.status(200).send(textContent);
    return;
  }

  res.status(200).json({
    success: true,
    data: { export: exportPayload },
  });
});
