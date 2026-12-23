import { generateQuestionPaperWithAI } from '../services/gemini.service.js';
import { validateQuestionPaper } from '../services/validation.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
export const generateQuestionPaper = asyncHandler(async (req, res) => {
    const input = req.body;
    const generated = await generateQuestionPaperWithAI(input);
    const validation = validateQuestionPaper({
        totalMarks: input.totalMarks,
        units: input.units,
        difficulty: input.difficulty,
        difficultyDistribution: input.difficultyDistribution,
        questionTypes: input.questionTypes,
        questions: generated.questions,
    });
    res.status(200).json({
        success: true,
        message: validation.isValid
            ? 'Question paper generated and validated successfully.'
            : 'Question paper generated. Please review validation warnings/errors.',
        data: {
            paper: {
                examTitle: generated.examTitle,
                courseCode: input.courseCode ?? '',
                subject: input.subject,
                syllabus: input.syllabus,
                topics: input.topics,
                units: input.units,
                totalMarks: input.totalMarks,
                durationMinutes: input.durationMinutes,
                difficulty: input.difficulty,
                difficultyDistribution: input.difficultyDistribution,
                questionTypes: input.questionTypes,
                instructions: generated.instructions,
                includeAnswerKey: input.includeAnswerKey ?? true,
                questions: generated.questions,
                generatedByModel: generated.model,
            },
            validation,
            meta: {
                model: generated.model,
                questionCount: generated.questions.length,
                generatedAt: new Date().toISOString(),
                requestedBy: req.user?.id,
            },
        },
    });
});
