import {
  Difficulty,
  ExamPaper,
  PaperConfigInput,
  PaperQuestion,
  Question,
  QuestionType,
} from '../types/exam';

export interface PaperValidationSummary {
  actualTotalMarks: number;
  maxMarks: number;
  marksDifference: number;
  isMarksMatched: boolean;
  unitBreakdown: {
    unit: string;
    actualMarks: number;
    targetMarks: number | null;
    questionCount: number;
    isMatched: boolean;
  }[];
  sectionBreakdown: {
    section: 'A' | 'B' | 'C';
    label: string;
    type: QuestionType;
    questions: PaperQuestion[];
    subtotal: number;
  }[];
  warnings: string[];
}

export function groupQuestionsBySection(questions: PaperQuestion[]) {
  const sectionA = questions.filter((q) => q.type === 'MCQ');
  const sectionB = questions.filter((q) => q.type === 'Short Answer');
  const sectionC = questions.filter((q) => q.type === 'Long Answer');

  return [
    {
      section: 'A' as const,
      label: 'Multiple Choice Questions',
      type: 'MCQ' as QuestionType,
      questions: sectionA,
      subtotal: sectionA.reduce((sum, q) => sum + q.marks, 0),
    },
    {
      section: 'B' as const,
      label: 'Short Answer Questions',
      type: 'Short Answer' as QuestionType,
      questions: sectionB,
      subtotal: sectionB.reduce((sum, q) => sum + q.marks, 0),
    },
    {
      section: 'C' as const,
      label: 'Long Answer Questions',
      type: 'Long Answer' as QuestionType,
      questions: sectionC,
      subtotal: sectionC.reduce((sum, q) => sum + q.marks, 0),
    },
  ];
}

export function analyzePaper(paper: ExamPaper): PaperValidationSummary {
  const actualTotalMarks = paper.questions.reduce((sum, q) => sum + q.marks, 0);
  const marksDifference = actualTotalMarks - paper.maxMarks;
  const isMarksMatched = marksDifference === 0;

  const sectionBreakdown = groupQuestionsBySection(paper.questions);

  // Combine allocated units and any units actually present in the paper
  const unitSet = new Set<string>();
  paper.unitAllocations.forEach((a) => unitSet.add(a.unit));
  paper.questions.forEach((q) => unitSet.add(q.unit));

  const unitBreakdown = Array.from(unitSet).map((unit) => {
    const target = paper.unitAllocations.find((a) => a.unit === unit)?.targetMarks ?? null;
    const unitQuestions = paper.questions.filter((q) => q.unit === unit);
    const actualMarks = unitQuestions.reduce((sum, q) => sum + q.marks, 0);
    return {
      unit,
      actualMarks,
      targetMarks: target,
      questionCount: unitQuestions.length,
      isMatched: target === null ? true : actualMarks === target,
    };
  });

  const warnings: string[] = [];

  if (paper.questions.length === 0) {
    warnings.push('No questions are currently assigned to this examination paper.');
  }

  if (!isMarksMatched) {
    const direction = marksDifference > 0 ? 'over' : 'under';
    warnings.push(
      `Total marks mismatch: assigned questions sum to ${actualTotalMarks} marks, which is ${Math.abs(
        marksDifference
      )} marks ${direction} the maximum of ${paper.maxMarks}.`
    );
  }

  unitBreakdown.forEach((u) => {
    if (u.targetMarks !== null && u.actualMarks !== u.targetMarks) {
      warnings.push(
        `${u.unit}: ${u.actualMarks} marks assigned vs ${u.targetMarks} marks target.`
      );
    }
  });

  return {
    actualTotalMarks,
    maxMarks: paper.maxMarks,
    marksDifference,
    isMarksMatched,
    unitBreakdown,
    sectionBreakdown,
    warnings,
  };
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = Math.floor((s / 4294967296) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Selects appropriate questions from the local Question Bank according to
 * user requirements (selected units, types, difficulties, question count, and target marks).
 * Designed as a pure function so it can be replaced later with an API call.
 */
export function generatePaperFromBank(
  config: PaperConfigInput,
  bank: Question[]
): ExamPaper {
  const seed = Date.now() % 100000;

  // 1. Primary pool: strictly matches units, types, difficulties
  const strictPool = deterministicShuffle(
    bank.filter(
      (q) =>
        config.selectedUnits.includes(q.unit) &&
        config.selectedTypes.includes(q.type) &&
        config.selectedDifficulties.includes(q.difficulty)
    ),
    seed
  );

  // 2. Fallback pool if strict pool has fewer questions than requested
  const unitAndTypePool = deterministicShuffle(
    bank.filter(
      (q) =>
        config.selectedUnits.includes(q.unit) &&
        config.selectedTypes.includes(q.type) &&
        !strictPool.some((s) => s.id === q.id)
    ),
    seed + 7
  );

  const unitOnlyPool = deterministicShuffle(
    bank.filter(
      (q) =>
        config.selectedUnits.includes(q.unit) &&
        !strictPool.some((s) => s.id === q.id) &&
        !unitAndTypePool.some((s) => s.id === q.id)
    ),
    seed + 13
  );

  const orderedPool = [...strictPool, ...unitAndTypePool, ...unitOnlyPool];
  const chosen: Question[] = [];
  const chosenIds = new Set<string>();
  let runningMarks = 0;

  const targetCount = Math.max(1, config.totalQuestions);

  // First pass: ensure balanced representation across selected question types and units
  const unitMarksUsed = new Map<string, number>();
  config.selectedUnits.forEach((u) => unitMarksUsed.set(u, 0));

  const tryAdd = (q: Question) => {
    if (chosenIds.has(q.id)) return false;
    chosenIds.add(q.id);
    chosen.push(q);
    runningMarks += q.marks;
    unitMarksUsed.set(q.unit, (unitMarksUsed.get(q.unit) ?? 0) + q.marks);
    return true;
  };

  // Seed at least one question per selected type (if count allows)
  for (const type of config.selectedTypes) {
    if (chosen.length >= targetCount) break;
    const match = orderedPool.find((q) => q.type === type && !chosenIds.has(q.id));
    if (match) tryAdd(match);
  }

  // Seed at least one question per selected unit (if count allows)
  for (const unit of config.selectedUnits) {
    if (chosen.length >= targetCount) break;
    if (chosen.some((q) => q.unit === unit)) continue;
    const match = orderedPool.find((q) => q.unit === unit && !chosenIds.has(q.id));
    if (match) tryAdd(match);
  }

  // Greedy score-based selection to match unit marks targets & max marks closely
  while (chosen.length < targetCount) {
    const remainingSlots = targetCount - chosen.length;
    const remainingMarks = config.maxMarks - runningMarks;
    const idealPerQuestion = remainingMarks / Math.max(1, remainingSlots);

    const candidates = orderedPool.filter((q) => !chosenIds.has(q.id));
    if (candidates.length === 0) break;

    let best = candidates[0];
    let bestScore = -Infinity;

    for (const q of candidates) {
      let score = 0;
      const diffFromIdeal = Math.abs(q.marks - idealPerQuestion);
      score -= diffFromIdeal * 2.2;

      const unitTarget =
        config.unitAllocations.find((a) => a.unit === q.unit)?.targetMarks ?? 0;
      const currentUnitMarks = unitMarksUsed.get(q.unit) ?? 0;
      const unitDeficit = unitTarget - currentUnitMarks;
      if (unitDeficit >= q.marks) {
        score += 8;
      } else if (unitDeficit > 0) {
        score += 4;
      }

      if (config.selectedDifficulties.includes(q.difficulty)) {
        score += 3;
      }
      if (config.selectedTypes.includes(q.type)) {
        score += 2.5;
      }
      if (runningMarks + q.marks <= config.maxMarks) {
        score += 3;
      } else {
        score -= 5;
      }

      if (score > bestScore) {
        bestScore = score;
        best = q;
      }
    }

    tryAdd(best);
  }

  // Sort by section order (MCQ -> Short Answer -> Long Answer), then unit
  const typeOrder: Record<QuestionType, number> = {
    MCQ: 0,
    'Short Answer': 1,
    'Long Answer': 2,
  };
  const diffOrder: Record<Difficulty, number> = {
    Easy: 0,
    Medium: 1,
    Hard: 2,
  };

  chosen.sort((a, b) => {
    const tDiff = typeOrder[a.type] - typeOrder[b.type];
    if (tDiff !== 0) return tDiff;
    const uDiff = a.unit.localeCompare(b.unit);
    if (uDiff !== 0) return uDiff;
    return diffOrder[a.difficulty] - diffOrder[b.difficulty];
  });

  const timestamp = Date.now();
  const paperQuestions: PaperQuestion[] = chosen.map((q, idx) => ({
    paperItemId: `item-${timestamp}-${idx}`,
    questionId: q.id,
    text: q.text,
    unit: q.unit,
    topic: q.topic,
    marks: q.marks,
    difficulty: q.difficulty,
    type: q.type,
    options: q.options ? [...q.options] : undefined,
  }));

  const instructions: string[] = [
    'Read all instructions carefully before answering.',
  ];
  if (config.selectedTypes.includes('MCQ')) {
    instructions.push('Section A contains Multiple Choice Questions. Select the single best option.');
  }
  if (config.selectedTypes.includes('Short Answer')) {
    instructions.push('Section B contains Short Answer Questions. Provide concise explanations and formulas.');
  }
  if (config.selectedTypes.includes('Long Answer')) {
    instructions.push('Section C contains Long Answer Questions. Include diagrams or worked derivations where relevant.');
  }
  instructions.push('Marks allotted to each question are displayed on the right margin.');

  const today = new Date().toISOString().slice(0, 10);

  return {
    id: `paper-${timestamp}`,
    examName: config.examName.trim(),
    institutionName: config.institutionName.trim(),
    subject: config.subject.trim(),
    classOrSemester: config.classOrSemester.trim(),
    duration: config.duration.trim(),
    maxMarks: config.maxMarks,
    createdAt: today,
    status: 'Draft',
    instructions,
    unitAllocations: config.unitAllocations.filter((a) =>
      config.selectedUnits.includes(a.unit)
    ),
    questions: paperQuestions,
  };
}

export function getReplacementCandidates(
  target: PaperQuestion,
  currentPaperQuestionIds: Set<string>,
  bank: Question[]
): Question[] {
  return bank
    .filter((q) => q.id !== target.questionId && !currentPaperQuestionIds.has(q.id))
    .sort((a, b) => {
      const score = (q: Question) => {
        let s = 0;
        if (q.type === target.type) s += 10;
        if (q.marks === target.marks) s += 6;
        if (q.unit === target.unit) s += 5;
        if (q.difficulty === target.difficulty) s += 2;
        return s;
      };
      return score(b) - score(a);
    });
}

export function formatPaperAsPlainText(paper: ExamPaper): string {
  const analysis = analyzePaper(paper);
  const lines: string[] = [];

  lines.push(paper.institutionName.toUpperCase());
  lines.push(paper.examName);
  lines.push(`Subject: ${paper.subject} | Class/Semester: ${paper.classOrSemester}`);
  lines.push(`Duration: ${paper.duration} | Maximum Marks: ${paper.maxMarks}`);
  lines.push(`Status: ${paper.status} | Date: ${paper.createdAt}`);
  lines.push('------------------------------------------------------------------------');
  lines.push('General Instructions:');
  paper.instructions.forEach((inst, i) => lines.push(`  ${i + 1}. ${inst}`));
  lines.push('');

  let qNumber = 1;
  analysis.sectionBreakdown.forEach((sec) => {
    if (sec.questions.length === 0) return;
    lines.push(`SECTION ${sec.section} — ${sec.label} (${sec.subtotal} Marks)`);
    lines.push('');
    sec.questions.forEach((q) => {
      lines.push(`Q${qNumber}. ${q.text} [${q.marks} ${q.marks === 1 ? 'Mark' : 'Marks'}]`);
      if (q.options && q.options.length > 0) {
        const labels = ['A', 'B', 'C', 'D', 'E'];
        q.options.forEach((opt, idx) => {
          lines.push(`    (${labels[idx] || idx + 1}) ${opt}`);
        });
      }
      lines.push('');
      qNumber++;
    });
  });

  lines.push('------------------------------------------------------------------------');
  lines.push(`Total Marks: ${analysis.actualTotalMarks} / ${paper.maxMarks}`);
  return lines.join('\n');
}

export function formatDateReadable(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
