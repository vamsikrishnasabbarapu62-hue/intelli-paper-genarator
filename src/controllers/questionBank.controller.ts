import type { Response } from 'express';
import mongoose from 'mongoose';
import { QuestionModel } from '../models/Question.model.js';
import type { AuthenticatedRequest, DifficultyLevel, QuestionType } from '../types/exam.types.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/sanitize.js';

export const createQuestion = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const payload = req.body as Record<string, unknown>;

  const question = await QuestionModel.create({
    ...payload,
    ownerId: req.user!.id,
  });

  res.status(201).json({
    success: true,
    message: 'Question saved to question bank.',
    data: { question: question.toJSON() },
  });
});

export const bulkCreateQuestions = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const { subject, courseCode, questions } = req.body as {
    subject?: string;
    courseCode?: string;
    questions: Array<Record<string, unknown>>;
  };

  const docsToInsert = questions.map((q) => {
    const resolvedSubject = (typeof q.subject === 'string' && q.subject.trim()) || subject;
    if (!resolvedSubject) {
      throw ApiError.badRequest(
        'Each question must include a subject, or provide a top-level subject for bulk save.'
      );
    }
    return {
      ...q,
      subject: resolvedSubject,
      courseCode: (typeof q.courseCode === 'string' ? q.courseCode : courseCode) ?? '',
      ownerId: req.user!.id,
    };
  });

  const saved = await QuestionModel.insertMany(docsToInsert, { ordered: true });

  res.status(201).json({
    success: true,
    message: `${saved.length} question(s) saved to question bank.`,
    data: {
      count: saved.length,
      questions: saved.map((doc) => doc.toJSON()),
    },
  });
});

export const listQuestions = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const query = req.query as unknown as {
    subject?: string;
    topic?: string;
    difficulty?: DifficultyLevel;
    type?: QuestionType;
    unitNumber?: number;
    search?: string;
    page: number;
    limit: number;
    sortBy: 'createdAt' | 'marks' | 'unitNumber' | 'subject' | 'difficulty';
    sortOrder: 'asc' | 'desc';
  };

  const filter: Record<string, unknown> = {
    ownerId: req.user!.id,
  };

  if (query.subject) {
    filter.subject = { $regex: escapeRegex(query.subject), $options: 'i' };
  }
  if (query.topic) {
    filter.topic = { $regex: escapeRegex(query.topic), $options: 'i' };
  }
  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }
  if (query.type) {
    filter.type = query.type;
  }
  if (typeof query.unitNumber === 'number') {
    filter.unitNumber = query.unitNumber;
  }
  if (query.search) {
    const safeRegex = escapeRegex(query.search);
    filter.$or = [
      { text: { $regex: safeRegex, $options: 'i' } },
      { topic: { $regex: safeRegex, $options: 'i' } },
      { subject: { $regex: safeRegex, $options: 'i' } },
      { tags: { $regex: safeRegex, $options: 'i' } },
    ];
  }

  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;
  const sort: Record<string, 1 | -1> = { [query.sortBy]: sortDirection };
  const skip = (query.page - 1) * query.limit;

  const [questions, total] = await Promise.all([
    QuestionModel.find(filter).sort(sort).skip(skip).limit(query.limit),
    QuestionModel.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      questions: questions.map((q) => q.toJSON()),
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    },
  });
});

export const getQuestionBankStats = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const ownerObjectId = new mongoose.Types.ObjectId(req.user!.id);

  const [summary] = await QuestionModel.aggregate([
    { $match: { ownerId: ownerObjectId } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        byDifficulty: [{ $group: { _id: '$difficulty', count: { $sum: 1 }, totalMarks: { $sum: '$marks' } } }],
        byType: [{ $group: { _id: '$type', count: { $sum: 1 }, totalMarks: { $sum: '$marks' } } }],
        bySubject: [
          { $group: { _id: '$subject', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 25 },
        ],
      },
    },
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalQuestions: summary?.total?.[0]?.count ?? 0,
      byDifficulty: summary?.byDifficulty ?? [],
      byType: summary?.byType ?? [],
      bySubject: summary?.bySubject ?? [],
    },
  });
});

export const getQuestionById = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const question = await QuestionModel.findOne({
    _id: req.params.id,
    ownerId: req.user!.id,
  });

  if (!question) {
    throw ApiError.notFound('Question not found.', 'QUESTION_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { question: question.toJSON() },
  });
});

export const updateQuestion = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const existing = await QuestionModel.findOne({
    _id: req.params.id,
    ownerId: req.user!.id,
  });

  if (!existing) {
    throw ApiError.notFound('Question not found.', 'QUESTION_NOT_FOUND');
  }

  const updates = req.body as Record<string, unknown>;
  Object.assign(existing, updates);
  await existing.save();

  res.status(200).json({
    success: true,
    message: 'Question updated successfully.',
    data: { question: existing.toJSON() },
  });
});

export const deleteQuestion = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const deleted = await QuestionModel.findOneAndDelete({
    _id: req.params.id,
    ownerId: req.user!.id,
  });

  if (!deleted) {
    throw ApiError.notFound('Question not found.', 'QUESTION_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    message: 'Question deleted successfully.',
    data: { id: deleted.id },
  });
});
