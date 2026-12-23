import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { getGeminiClient, isGeminiConfigured } from '../config/gemini.js';
import { DifficultyLevel, QuestionType, } from '../types/exam.types.js';
import { ApiError } from '../utils/ApiError.js';
const QUESTION_PAPER_JSON_SCHEMA = {
    type: 'object',
    properties: {
        examTitle: {
            type: 'string',
            description: 'Formal examination title suitable for printing at the top of the paper.',
        },
        instructions: {
            type: 'array',
            items: { type: 'string' },
            description: 'Clear student instructions for attempting the examination.',
        },
        questions: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    text: { type: 'string', description: 'Complete, unambiguous question prompt.' },
                    type: {
                        type: 'string',
                        enum: ['MCQ', 'Short Answer', 'Long Answer'],
                        description: 'Question type matching the requested types.',
                    },
                    difficulty: {
                        type: 'string',
                        enum: ['Easy', 'Medium', 'Hard'],
                        description: 'Difficulty level of this question.',
                    },
                    marks: {
                        type: 'number',
                        description: 'Positive numeric mark allocation for this question.',
                    },
                    unitNumber: {
                        type: 'integer',
                        description: 'Unit number from the provided units list.',
                    },
                    unitTitle: {
                        type: 'string',
                        description: 'Title of the corresponding unit.',
                    },
                    topic: {
                        type: 'string',
                        description: 'Specific syllabus topic assessed by this question.',
                    },
                    options: {
                        type: 'array',
                        items: { type: 'string' },
                        description: 'Exactly 4 distinct options for MCQ questions; empty array for Short/Long Answer.',
                    },
                    answer: {
                        type: 'string',
                        description: 'Correct option text for MCQ, or concise model answer / marking key for Short/Long Answer.',
                    },
                    explanation: {
                        type: 'string',
                        description: 'Brief explanation or rubric notes for grading.',
                    },
                    bloomLevel: {
                        type: 'string',
                        description: "Bloom's taxonomy level (Remember, Understand, Apply, Analyze, Evaluate, Create).",
                    },
                    tags: {
                        type: 'array',
                        items: { type: 'string' },
                        description: 'Short keyword tags for indexing in the question bank.',
                    },
                },
                required: ['text', 'type', 'difficulty', 'marks', 'unitNumber', 'topic', 'options', 'answer'],
            },
        },
    },
    required: ['examTitle', 'instructions', 'questions'],
};
const SYSTEM_INSTRUCTION = `You are ExamCraft AI, an expert university examination paper designer and academic evaluator.
Generate rigorous, original, unambiguous, syllabus-aligned exam questions strictly following the provided blueprint.

Strict requirements:
1. The sum of "marks" across ALL generated questions MUST equal the requested totalMarks EXACTLY.
2. Every unit listed in the request MUST be covered by at least one question, using the exact unitNumber provided. Respect any targetMarks or weightage.
3. Only use the requested questionTypes ("MCQ", "Short Answer", "Long Answer"). Include at least one question of each requested type when totalMarks allows.
4. For MCQ questions, provide exactly 4 plausible, distinct options (no "All of the above" clutter unless pedagogically appropriate) and set "answer" to the exact text of the correct option.
5. For Short Answer and Long Answer questions, set "options" to [] and provide a clear, gradable marking key / model answer in "answer".
6. Avoid duplicate or near-duplicate questions. Assess distinct concepts across the requested topics.
7. Align difficulty distribution carefully with the requested difficulty level or explicit percentages.
8. Include formal exam instructions covering time, total marks, and section guidance.
9. Return strictly valid JSON matching the schema.`;
const isRetryableError = (error) => {
    if (!(error instanceof Error))
        return false;
    const msg = error.message.toLowerCase();
    const status = error.status;
    return (status === 429 ||
        status === 500 ||
        status === 502 ||
        status === 503 ||
        status === 504 ||
        msg.includes('timeout') ||
        msg.includes('temporarily unavailable') ||
        msg.includes('econnreset'));
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const mapGeminiError = (error) => {
    const status = error?.status;
    const message = error instanceof Error ? error.message : 'Unknown Gemini API error';
    const lower = message.toLowerCase();
    if (lower.includes('not configured')) {
        return ApiError.serviceUnavailable('GEMINI_API_KEY is not configured on the server. Please add it in your environment or Settings > Secrets.', 'GEMINI_NOT_CONFIGURED');
    }
    if (status === 403 || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
        return ApiError.serviceUnavailable('Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.', 'GEMINI_AUTH_FAILED');
    }
    if (status === 429 || lower.includes('resource_exhausted')) {
        return new ApiError(429, 'Gemini API rate limit or quota reached. Please retry shortly or check your API billing tier.', 'GEMINI_QUOTA_EXCEEDED');
    }
    if (status === 404 || lower.includes('not_found')) {
        return new ApiError(502, `Configured Gemini model ("${env.geminiModel}") was not found or is unavailable.`, 'GEMINI_MODEL_NOT_FOUND');
    }
    return new ApiError(502, `Failed to generate question paper from Gemini API: ${message}`, 'GEMINI_UPSTREAM_ERROR');
};
export const generateQuestionPaperWithAI = async (input) => {
    if (!isGeminiConfigured()) {
        throw ApiError.serviceUnavailable('GEMINI_API_KEY is not configured on the server. Please add it in your environment or Settings > Secrets.', 'GEMINI_NOT_CONFIGURED');
    }
    const ai = getGeminiClient();
    const model = env.geminiModel;
    const unitSummary = input.units
        .map((u) => {
        const targetInfo = u.targetMarks !== undefined
            ? ` | Target Marks: ${u.targetMarks}`
            : u.weightage !== undefined
                ? ` | Weightage: ${u.weightage}%`
                : '';
        return `- Unit ${u.unitNumber}: ${u.title}${targetInfo}\n  Topics: ${u.topics.length ? u.topics.join(', ') : 'See general syllabus'}`;
    })
        .join('\n');
    const difficultyGuidance = input.difficultyDistribution
        ? `Exact target difficulty distribution (by marks): Easy ${input.difficultyDistribution.Easy}%, Medium ${input.difficultyDistribution.Medium}%, Hard ${input.difficultyDistribution.Hard}%.`
        : input.difficulty === DifficultyLevel.EASY
            ? 'Overall Difficulty: Easy (target ~60% Easy, ~30% Medium, ~10% Hard).'
            : input.difficulty === DifficultyLevel.HARD
                ? 'Overall Difficulty: Hard (target ~15% Easy, ~35% Medium, ~50% Hard).'
                : 'Overall Difficulty: Medium (target ~25% Easy, ~50% Medium, ~25% Hard).';
    const prompt = `Generate a complete structured examination paper with the following specifications:

Exam Title: ${input.examTitle || `${input.subject} Examination`}
Course Code: ${input.courseCode || 'N/A'}
Subject: ${input.subject}
Total Marks: ${input.totalMarks} (MUST sum to exactly ${input.totalMarks})
Exam Duration: ${input.durationMinutes} minutes
Allowed Question Types: ${input.questionTypes.join(', ')}
${difficultyGuidance}

Syllabus:
${input.syllabus}

Core Topics to Assess:
${input.topics.map((t) => `- ${t}`).join('\n')}

Unit-wise Details:
${unitSummary}

${input.instructions?.length ? `Preferred Instructions:\n${input.instructions.map((i) => `- ${i}`).join('\n')}` : ''}
${input.additionalNotes ? `Additional Teacher Notes:\n${input.additionalNotes}` : ''}

Verify mentally before outputting:
- Sum of question marks === ${input.totalMarks}
- Every unit number (${input.units.map((u) => u.unitNumber).join(', ')}) appears at least once
- Every question is unique and clearly phrased
- MCQs include 4 distinct options and a matching answer`;
    let lastError;
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
            const interaction = await ai.interactions.create({
                model,
                input: prompt,
                system_instruction: SYSTEM_INSTRUCTION,
                store: false,
                response_format: {
                    type: 'text',
                    mime_type: 'application/json',
                    schema: QUESTION_PAPER_JSON_SCHEMA,
                },
            });
            const rawText = interaction.output_text?.trim();
            if (!rawText) {
                throw new Error('Gemini returned an empty response body.');
            }
            const parsed = JSON.parse(rawText);
            if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
                throw new Error('Gemini returned an invalid or empty question list.');
            }
            const unitTitleMap = new Map(input.units.map((u) => [u.unitNumber, u.title]));
            const normalizedQuestions = parsed.questions.map((q) => {
                const type = Object.values(QuestionType).includes(q.type) ? q.type : input.questionTypes[0];
                const difficulty = Object.values(DifficultyLevel).includes(q.difficulty)
                    ? q.difficulty
                    : input.difficulty;
                return {
                    id: crypto.randomUUID(),
                    text: String(q.text ?? '').trim(),
                    type,
                    difficulty,
                    marks: Number(q.marks) > 0 ? Number(q.marks) : 1,
                    unitNumber: Number.isInteger(q.unitNumber) ? q.unitNumber : input.units[0].unitNumber,
                    unitTitle: q.unitTitle?.trim() || unitTitleMap.get(q.unitNumber) || '',
                    topic: q.topic?.trim() || input.topics[0] || input.subject,
                    options: type === QuestionType.MCQ && Array.isArray(q.options) ? q.options.map((o) => String(o).trim()).filter(Boolean) : [],
                    answer: String(q.answer ?? '').trim(),
                    explanation: q.explanation ? String(q.explanation).trim() : '',
                    bloomLevel: q.bloomLevel ? String(q.bloomLevel).trim() : '',
                    tags: Array.isArray(q.tags) ? q.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10) : [],
                };
            });
            return {
                examTitle: parsed.examTitle?.trim() || input.examTitle || `${input.subject} Examination`,
                instructions: Array.isArray(parsed.instructions) && parsed.instructions.length > 0
                    ? parsed.instructions.map((s) => String(s).trim()).filter(Boolean)
                    : input.instructions?.length
                        ? input.instructions
                        : [
                            `Time Allowed: ${input.durationMinutes} minutes.`,
                            `Maximum Marks: ${input.totalMarks}.`,
                            'Answer all questions carefully. Figures to the right indicate full marks.',
                        ],
                questions: normalizedQuestions,
                model,
            };
        }
        catch (error) {
            lastError = error;
            if (attempt < maxAttempts && isRetryableError(error)) {
                const delayMs = 600 * Math.pow(2, attempt - 1);
                await sleep(delayMs);
                continue;
            }
            break;
        }
    }
    throw mapGeminiError(lastError);
};
