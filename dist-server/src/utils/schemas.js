import { z } from 'zod';
import { DifficultyLevel, PaperStatus, QuestionType } from '../types/exam.types.js';
const DifficultyEnum = z.nativeEnum(DifficultyLevel);
const QuestionTypeEnum = z.nativeEnum(QuestionType);
const PaperStatusEnum = z.nativeEnum(PaperStatus);
export const registerSchema = z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().toLowerCase().email('Valid email address is required').max(160),
    password: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .max(128, 'Password cannot exceed 128 characters')
        .regex(/[A-Za-z]/, 'Password must contain at least one letter')
        .regex(/\d/, 'Password must contain at least one number'),
    department: z.string().trim().max(120).optional().default(''),
    institution: z.string().trim().max(160).optional().default(''),
});
export const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email('Valid email address is required').max(160),
    password: z.string().min(1, 'Password is required').max(128),
});
export const updateProfileSchema = z
    .object({
    name: z.string().trim().min(2).max(100).optional(),
    department: z.string().trim().max(120).optional(),
    institution: z.string().trim().max(160).optional(),
})
    .refine((val) => Object.keys(val).length > 0, {
    message: 'At least one profile field must be provided.',
});
export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: z
        .string()
        .min(8, 'New password must be at least 8 characters')
        .max(128)
        .regex(/[A-Za-z]/, 'New password must contain at least one letter')
        .regex(/\d/, 'New password must contain at least one number'),
});
export const unitDetailSchema = z.object({
    unitNumber: z.number().int().min(1).max(50),
    title: z.string().trim().min(1, 'Unit title is required').max(200),
    topics: z.array(z.string().trim().min(1).max(200)).max(50).default([]),
    targetMarks: z.number().positive().max(500).optional(),
    weightage: z.number().min(0).max(100).optional(),
});
export const difficultyDistributionSchema = z
    .object({
    Easy: z.number().min(0).max(100),
    Medium: z.number().min(0).max(100),
    Hard: z.number().min(0).max(100),
})
    .refine((dist) => {
    const total = dist.Easy + dist.Medium + dist.Hard;
    return total >= 98 && total <= 102;
}, { message: 'Difficulty distribution percentages must sum to 100.' });
export const questionItemSchema = z
    .object({
    id: z.string().trim().max(100).optional(),
    text: z.string().trim().min(5, 'Question text must be at least 5 characters').max(3000),
    type: QuestionTypeEnum,
    difficulty: DifficultyEnum,
    marks: z.number().min(0.5, 'Marks must be greater than 0').max(100),
    unitNumber: z.number().int().min(1).max(50),
    unitTitle: z.string().trim().max(200).optional().default(''),
    topic: z.string().trim().min(1, 'Topic is required').max(200),
    options: z.array(z.string().trim().min(1).max(500)).max(6).optional().default([]),
    answer: z.string().trim().min(1, 'Answer is required').max(5000),
    explanation: z.string().trim().max(3000).optional().default(''),
    bloomLevel: z.string().trim().max(60).optional().default(''),
    tags: z.array(z.string().trim().min(1).max(50)).max(20).optional().default([]),
})
    .superRefine((q, ctx) => {
    if (q.type === QuestionType.MCQ && q.options.length < 2) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['options'],
            message: 'MCQ questions must include at least 2 options.',
        });
    }
});
export const generatePaperSchema = z.object({
    examTitle: z.string().trim().min(2).max(200).optional(),
    courseCode: z.string().trim().max(40).optional().default(''),
    subject: z.string().trim().min(2, 'Subject name is required').max(160),
    syllabus: z.string().trim().min(5, 'Syllabus details are required').max(15000),
    topics: z.array(z.string().trim().min(1).max(200)).min(1, 'At least one topic is required').max(100),
    units: z.array(unitDetailSchema).min(1, 'At least one unit detail is required').max(25),
    totalMarks: z.number().int().min(5, 'Total marks must be at least 5').max(500),
    durationMinutes: z.number().int().min(10, 'Duration must be at least 10 minutes').max(480),
    difficulty: DifficultyEnum,
    difficultyDistribution: difficultyDistributionSchema.optional(),
    questionTypes: z
        .array(QuestionTypeEnum)
        .min(1, 'At least one question type is required')
        .max(3)
        .transform((types) => Array.from(new Set(types))),
    instructions: z.array(z.string().trim().min(1).max(500)).max(20).optional(),
    includeAnswerKey: z.boolean().optional().default(true),
    additionalNotes: z.string().trim().max(2000).optional(),
});
export const validatePaperSchema = z
    .object({
    paperId: z.string().trim().regex(/^[a-fA-F0-9]{24}$/, 'Invalid paperId format').optional(),
    subject: z.string().trim().min(1).max(160).optional(),
    totalMarks: z.number().min(1).max(500).optional(),
    units: z.array(unitDetailSchema).max(25).optional(),
    difficulty: DifficultyEnum.optional(),
    difficultyDistribution: difficultyDistributionSchema.optional(),
    questionTypes: z.array(QuestionTypeEnum).max(3).optional(),
    questions: z.array(questionItemSchema).max(300).optional(),
})
    .refine((data) => Boolean(data.paperId) || (Array.isArray(data.questions) && typeof data.totalMarks === 'number'), {
    message: 'Provide either paperId or both totalMarks and questions to validate.',
});
export const createBankQuestionSchema = questionItemSchema.and(z.object({
    subject: z.string().trim().min(2, 'Subject is required').max(160),
    courseCode: z.string().trim().max(40).optional().default(''),
    source: z.enum(['generated', 'manual']).optional().default('generated'),
}));
export const bulkCreateBankQuestionsSchema = z.object({
    subject: z.string().trim().min(2).max(160).optional(),
    courseCode: z.string().trim().max(40).optional().default(''),
    questions: z
        .array(questionItemSchema.and(z.object({
        subject: z.string().trim().min(2).max(160).optional(),
        courseCode: z.string().trim().max(40).optional(),
        source: z.enum(['generated', 'manual']).optional().default('generated'),
    })))
        .min(1, 'At least one question is required')
        .max(100, 'Cannot bulk-save more than 100 questions at once'),
});
export const updateBankQuestionSchema = z
    .object({
    subject: z.string().trim().min(2).max(160).optional(),
    courseCode: z.string().trim().max(40).optional(),
    unitNumber: z.number().int().min(1).max(50).optional(),
    unitTitle: z.string().trim().max(200).optional(),
    topic: z.string().trim().min(1).max(200).optional(),
    text: z.string().trim().min(5).max(3000).optional(),
    type: QuestionTypeEnum.optional(),
    difficulty: DifficultyEnum.optional(),
    marks: z.number().min(0.5).max(100).optional(),
    options: z.array(z.string().trim().min(1).max(500)).max(6).optional(),
    answer: z.string().trim().min(1).max(5000).optional(),
    explanation: z.string().trim().max(3000).optional(),
    bloomLevel: z.string().trim().max(60).optional(),
    tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
})
    .refine((val) => Object.keys(val).length > 0, {
    message: 'At least one field must be provided to update.',
});
export const questionBankQuerySchema = z.object({
    subject: z.string().trim().max(160).optional(),
    topic: z.string().trim().max(200).optional(),
    difficulty: DifficultyEnum.optional(),
    type: QuestionTypeEnum.optional(),
    unitNumber: z.coerce.number().int().min(1).max(50).optional(),
    search: z.string().trim().max(200).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sortBy: z.enum(['createdAt', 'marks', 'unitNumber', 'subject', 'difficulty']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
export const createPaperSchema = z.object({
    examTitle: z.string().trim().min(2, 'Exam title is required').max(200),
    courseCode: z.string().trim().max(40).optional().default(''),
    subject: z.string().trim().min(2, 'Subject is required').max(160),
    syllabus: z.string().trim().max(15000).optional().default(''),
    topics: z.array(z.string().trim().min(1).max(200)).max(100).optional().default([]),
    units: z.array(unitDetailSchema).max(25).optional().default([]),
    totalMarks: z.number().min(1).max(500),
    durationMinutes: z.number().int().min(10).max(480),
    difficulty: DifficultyEnum,
    difficultyDistribution: difficultyDistributionSchema.optional(),
    questionTypes: z.array(QuestionTypeEnum).min(1).max(3),
    instructions: z.array(z.string().trim().min(1).max(500)).max(20).optional().default([]),
    questions: z.array(questionItemSchema).min(1, 'Paper must contain at least one question').max(300),
    includeAnswerKey: z.boolean().optional().default(true),
    status: PaperStatusEnum.optional().default(PaperStatus.DRAFT),
    generatedByModel: z.string().trim().max(100).optional().default(''),
});
export const updatePaperSchema = z
    .object({
    examTitle: z.string().trim().min(2).max(200).optional(),
    courseCode: z.string().trim().max(40).optional(),
    subject: z.string().trim().min(2).max(160).optional(),
    syllabus: z.string().trim().max(15000).optional(),
    topics: z.array(z.string().trim().min(1).max(200)).max(100).optional(),
    units: z.array(unitDetailSchema).max(25).optional(),
    totalMarks: z.number().min(1).max(500).optional(),
    durationMinutes: z.number().int().min(10).max(480).optional(),
    difficulty: DifficultyEnum.optional(),
    difficultyDistribution: difficultyDistributionSchema.optional(),
    questionTypes: z.array(QuestionTypeEnum).min(1).max(3).optional(),
    instructions: z.array(z.string().trim().min(1).max(500)).max(20).optional(),
    questions: z.array(questionItemSchema).min(1).max(300).optional(),
    includeAnswerKey: z.boolean().optional(),
    status: PaperStatusEnum.optional(),
})
    .refine((val) => Object.keys(val).length > 0, {
    message: 'At least one field must be provided to update.',
});
export const paperQuerySchema = z.object({
    subject: z.string().trim().max(160).optional(),
    difficulty: DifficultyEnum.optional(),
    status: PaperStatusEnum.optional(),
    search: z.string().trim().max(200).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sortBy: z.enum(['createdAt', 'updatedAt', 'totalMarks', 'examTitle', 'subject']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
