import { DifficultyLevel, QuestionType, } from '../types/exam.types.js';
import { calculateJaccardSimilarity, normalizeTextForComparison } from '../utils/sanitize.js';
const NEAR_DUPLICATE_THRESHOLD = 0.72;
const DIFFICULTY_TOLERANCE_PERCENT = 15;
export const validateQuestionPaper = (payload) => {
    const { totalMarks, units = [], difficulty, difficultyDistribution, questionTypes = [], questions } = payload;
    const errors = [];
    const warnings = [];
    if (!questions || questions.length === 0) {
        errors.push({
            code: 'NO_QUESTIONS',
            field: 'questions',
            message: 'The question paper contains no questions.',
        });
    }
    // 1. Verify total marks and per-question structure
    let totalMarksActual = 0;
    const unitMarksMap = new Map();
    const difficultyBreakdown = {
        Easy: { count: 0, marks: 0, percentage: 0 },
        Medium: { count: 0, marks: 0, percentage: 0 },
        Hard: { count: 0, marks: 0, percentage: 0 },
    };
    const questionTypeBreakdown = {
        MCQ: { count: 0, marks: 0 },
        'Short Answer': { count: 0, marks: 0 },
        'Long Answer': { count: 0, marks: 0 },
    };
    questions.forEach((question, index) => {
        const qMarks = Number(question.marks);
        if (!Number.isFinite(qMarks) || qMarks <= 0) {
            errors.push({
                code: 'INVALID_MARKS',
                field: `questions[${index}].marks`,
                questionIndices: [index],
                message: `Question ${index + 1} has invalid marks (${question.marks}). Marks must be a positive number.`,
            });
        }
        else {
            totalMarksActual += qMarks;
        }
        if (!question.answer || !question.answer.trim()) {
            errors.push({
                code: 'MISSING_ANSWER',
                field: `questions[${index}].answer`,
                questionIndices: [index],
                message: `Question ${index + 1} is missing an answer or marking key.`,
            });
        }
        if (question.type === QuestionType.MCQ) {
            const options = Array.isArray(question.options) ? question.options.filter(Boolean) : [];
            if (options.length < 2) {
                errors.push({
                    code: 'MCQ_INSUFFICIENT_OPTIONS',
                    field: `questions[${index}].options`,
                    questionIndices: [index],
                    message: `MCQ Question ${index + 1} must have at least 2 options.`,
                });
            }
            else if (options.length < 4) {
                warnings.push({
                    code: 'MCQ_FEWER_THAN_FOUR_OPTIONS',
                    field: `questions[${index}].options`,
                    questionIndices: [index],
                    message: `MCQ Question ${index + 1} has ${options.length} options (4 options are recommended).`,
                });
            }
            if (options.length >= 2 && question.answer) {
                const normalizedAnswer = normalizeTextForComparison(question.answer);
                const matchesOption = options.some((opt) => {
                    const normalizedOpt = normalizeTextForComparison(opt);
                    return (normalizedOpt === normalizedAnswer ||
                        normalizedOpt.startsWith(`${normalizedAnswer} `) ||
                        normalizedAnswer.includes(normalizedOpt));
                });
                const isLetterLabel = /^[a-dA-D](\)|\.|\s|$)/.test(question.answer.trim());
                if (!matchesOption && !isLetterLabel) {
                    warnings.push({
                        code: 'MCQ_ANSWER_OPTION_MISMATCH',
                        field: `questions[${index}].answer`,
                        questionIndices: [index],
                        message: `MCQ Question ${index + 1} answer may not directly match any listed option.`,
                    });
                }
            }
        }
        // Track unit coverage
        const unitStat = unitMarksMap.get(question.unitNumber) ?? { count: 0, marks: 0 };
        unitStat.count += 1;
        unitStat.marks += Number.isFinite(qMarks) && qMarks > 0 ? qMarks : 0;
        unitMarksMap.set(question.unitNumber, unitStat);
        // Track difficulty
        if (difficultyBreakdown[question.difficulty]) {
            difficultyBreakdown[question.difficulty].count += 1;
            difficultyBreakdown[question.difficulty].marks += Number.isFinite(qMarks) && qMarks > 0 ? qMarks : 0;
        }
        // Track question type
        if (questionTypeBreakdown[question.type]) {
            questionTypeBreakdown[question.type].count += 1;
            questionTypeBreakdown[question.type].marks += Number.isFinite(qMarks) && qMarks > 0 ? qMarks : 0;
        }
    });
    totalMarksActual = Number(totalMarksActual.toFixed(2));
    const marksDifference = Number((totalMarksActual - totalMarks).toFixed(2));
    if (Math.abs(marksDifference) > 0.01) {
        errors.push({
            code: 'TOTAL_MARKS_MISMATCH',
            field: 'totalMarks',
            message: `Total marks mismatch: expected ${totalMarks}, but questions sum to ${totalMarksActual} (difference: ${marksDifference > 0 ? '+' : ''}${marksDifference}).`,
        });
    }
    // 2. Unit coverage verification
    const unitCoverage = [];
    if (units.length > 0) {
        for (const unit of units) {
            const stat = unitMarksMap.get(unit.unitNumber) ?? { count: 0, marks: 0 };
            const computedTargetMarks = unit.targetMarks !== undefined
                ? unit.targetMarks
                : unit.weightage !== undefined
                    ? Number(((unit.weightage / 100) * totalMarks).toFixed(2))
                    : undefined;
            const covered = stat.count > 0;
            unitCoverage.push({
                unitNumber: unit.unitNumber,
                title: unit.title,
                questionCount: stat.count,
                actualMarks: Number(stat.marks.toFixed(2)),
                targetMarks: computedTargetMarks,
                covered,
            });
            if (!covered) {
                errors.push({
                    code: 'UNIT_NOT_COVERED',
                    field: 'units',
                    unitNumber: unit.unitNumber,
                    message: `Requested Unit ${unit.unitNumber} ("${unit.title}") has no questions.`,
                });
            }
            else if (computedTargetMarks !== undefined && Math.abs(stat.marks - computedTargetMarks) > Math.max(2, totalMarks * 0.05)) {
                warnings.push({
                    code: 'UNIT_WEIGHTAGE_IMBALANCE',
                    field: 'units',
                    unitNumber: unit.unitNumber,
                    message: `Unit ${unit.unitNumber} ("${unit.title}") has ${stat.marks} marks vs target ${computedTargetMarks} marks.`,
                });
            }
        }
        const validUnitNumbers = new Set(units.map((u) => u.unitNumber));
        for (const [unitNum] of unitMarksMap.entries()) {
            if (!validUnitNumbers.has(unitNum)) {
                warnings.push({
                    code: 'UNEXPECTED_UNIT_NUMBER',
                    field: 'units',
                    unitNumber: unitNum,
                    message: `One or more questions reference Unit ${unitNum}, which was not in the requested unit list.`,
                });
            }
        }
    }
    else {
        for (const [unitNum, stat] of Array.from(unitMarksMap.entries()).sort((a, b) => a[0] - b[0])) {
            unitCoverage.push({
                unitNumber: unitNum,
                title: `Unit ${unitNum}`,
                questionCount: stat.count,
                actualMarks: Number(stat.marks.toFixed(2)),
                covered: stat.count > 0,
            });
        }
    }
    // 3. Difficulty distribution verification
    const denominator = totalMarksActual > 0 ? totalMarksActual : questions.length;
    Object.keys(difficultyBreakdown).forEach((level) => {
        const metric = difficultyBreakdown[level];
        const basis = totalMarksActual > 0 ? metric.marks : metric.count;
        metric.percentage = denominator > 0 ? Number(((basis / denominator) * 100).toFixed(1)) : 0;
    });
    if (questions.length > 0) {
        if (difficultyDistribution) {
            Object.keys(difficultyDistribution).forEach((level) => {
                const expectedPct = difficultyDistribution[level];
                const actualPct = difficultyBreakdown[level].percentage;
                if (Math.abs(actualPct - expectedPct) > DIFFICULTY_TOLERANCE_PERCENT) {
                    warnings.push({
                        code: 'DIFFICULTY_DISTRIBUTION_DRIFT',
                        field: 'difficultyDistribution',
                        message: `${level} difficulty is ${actualPct}% of marks, differing from target ${expectedPct}% by more than ${DIFFICULTY_TOLERANCE_PERCENT}%.`,
                    });
                }
            });
        }
        else if (difficulty) {
            const targetPct = difficultyBreakdown[difficulty].percentage;
            if (difficulty === DifficultyLevel.EASY && targetPct < 45) {
                warnings.push({
                    code: 'DIFFICULTY_MISMATCH',
                    field: 'difficulty',
                    message: `Paper requested "${difficulty}" difficulty, but only ${targetPct}% of marks are Easy.`,
                });
            }
            else if (difficulty === DifficultyLevel.HARD && targetPct < 40) {
                warnings.push({
                    code: 'DIFFICULTY_MISMATCH',
                    field: 'difficulty',
                    message: `Paper requested "${difficulty}" difficulty, but only ${targetPct}% of marks are Hard.`,
                });
            }
            else if (difficulty === DifficultyLevel.MEDIUM && difficultyBreakdown.Medium.percentage < 30) {
                warnings.push({
                    code: 'DIFFICULTY_MISMATCH',
                    field: 'difficulty',
                    message: `Paper requested "${difficulty}" difficulty, but only ${difficultyBreakdown.Medium.percentage}% of marks are Medium.`,
                });
            }
        }
    }
    // 4. Question type coverage
    if (questionTypes.length > 0 && questions.length > 0) {
        for (const reqType of questionTypes) {
            if (questionTypeBreakdown[reqType].count === 0) {
                warnings.push({
                    code: 'QUESTION_TYPE_MISSING',
                    field: 'questionTypes',
                    message: `Requested question type "${reqType}" is not represented in the paper.`,
                });
            }
        }
    }
    // 5. Duplicate question detection (exact + Jaccard near-duplicate)
    const duplicatePairs = [];
    for (let i = 0; i < questions.length; i += 1) {
        const normA = normalizeTextForComparison(questions[i].text);
        for (let j = i + 1; j < questions.length; j += 1) {
            const normB = normalizeTextForComparison(questions[j].text);
            if (!normA || !normB)
                continue;
            if (normA === normB) {
                duplicatePairs.push({
                    questionIndexA: i,
                    questionIndexB: j,
                    similarity: 1,
                    matchType: 'exact',
                    previewA: questions[i].text.slice(0, 100),
                    previewB: questions[j].text.slice(0, 100),
                });
                errors.push({
                    code: 'EXACT_DUPLICATE_QUESTION',
                    field: 'questions',
                    questionIndices: [i, j],
                    message: `Questions ${i + 1} and ${j + 1} are exact duplicates.`,
                });
            }
            else {
                const similarity = calculateJaccardSimilarity(questions[i].text, questions[j].text);
                if (similarity >= NEAR_DUPLICATE_THRESHOLD) {
                    duplicatePairs.push({
                        questionIndexA: i,
                        questionIndexB: j,
                        similarity,
                        matchType: 'near',
                        previewA: questions[i].text.slice(0, 100),
                        previewB: questions[j].text.slice(0, 100),
                    });
                    warnings.push({
                        code: 'NEAR_DUPLICATE_QUESTION',
                        field: 'questions',
                        questionIndices: [i, j],
                        message: `Questions ${i + 1} and ${j + 1} appear very similar (${Math.round(similarity * 100)}% overlap).`,
                    });
                }
            }
        }
    }
    // Score calculation (0-100)
    const penalty = errors.length * 18 + warnings.length * 5;
    const score = Math.max(0, Math.min(100, 100 - penalty));
    const isValid = errors.length === 0;
    const summary = isValid
        ? warnings.length === 0
            ? 'Question paper passed all validation checks with no issues.'
            : `Question paper is valid with ${warnings.length} warning(s) to review.`
        : `Question paper failed validation with ${errors.length} error(s) and ${warnings.length} warning(s).`;
    return {
        isValid,
        score,
        summary,
        errors,
        warnings,
        metrics: {
            questionCount: questions.length,
            totalMarksExpected: totalMarks,
            totalMarksActual,
            marksDifference,
            unitCoverage,
            difficultyBreakdown,
            questionTypeBreakdown,
            duplicatePairs,
        },
    };
};
