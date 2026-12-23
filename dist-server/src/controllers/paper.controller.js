import { QuestionPaperModel, } from '../models/QuestionPaper.model.js';
import { buildExportPayload, formatExportAsPlainText } from '../services/export.service.js';
import { validateQuestionPaper } from '../services/validation.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/sanitize.js';
export const createPaper = asyncHandler(async (req, res) => {
    const body = req.body;
    const validation = validateQuestionPaper({
        totalMarks: body.totalMarks,
        units: body.units,
        difficulty: body.difficulty,
        difficultyDistribution: body.difficultyDistribution,
        questionTypes: body.questionTypes,
        questions: body.questions,
    });
    const paper = await QuestionPaperModel.create({
        ...body,
        ownerId: req.user.id,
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
export const listPapers = asyncHandler(async (req, res) => {
    const query = req.query;
    const filter = {
        ownerId: req.user.id,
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
    const sort = { [query.sortBy]: sortDirection };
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
export const getPaperById = asyncHandler(async (req, res) => {
    const paper = await QuestionPaperModel.findOne({
        _id: req.params.id,
        ownerId: req.user.id,
    });
    if (!paper) {
        throw ApiError.notFound('Question paper not found.', 'PAPER_NOT_FOUND');
    }
    res.status(200).json({
        success: true,
        data: { paper: paper.toJSON() },
    });
});
export const updatePaper = asyncHandler(async (req, res) => {
    const paper = await QuestionPaperModel.findOne({
        _id: req.params.id,
        ownerId: req.user.id,
    });
    if (!paper) {
        throw ApiError.notFound('Question paper not found.', 'PAPER_NOT_FOUND');
    }
    const updates = req.body;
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
export const deletePaper = asyncHandler(async (req, res) => {
    const deleted = await QuestionPaperModel.findOneAndDelete({
        _id: req.params.id,
        ownerId: req.user.id,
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
export const exportPaper = asyncHandler(async (req, res) => {
    const paper = await QuestionPaperModel.findOne({
        _id: req.params.id,
        ownerId: req.user.id,
    });
    if (!paper) {
        throw ApiError.notFound('Question paper not found.', 'PAPER_NOT_FOUND');
    }
    const includeAnswersParam = req.query.includeAnswers;
    const includeAnswers = typeof includeAnswersParam === 'string'
        ? includeAnswersParam.toLowerCase() !== 'false'
        : paper.includeAnswerKey;
    const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'json';
    const exportPayload = buildExportPayload(paper, req.user, includeAnswers);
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
